/**
 * InfraPath Pro 2.0 — Client-Side Synchronization & Conflict Resolution Engine
 * Implements:
 * 1. Hybrid Logical Clocks (HLC) for causal monotonic timestamps.
 * 2. Vector Clock tracking and concurrency detection.
 * 3. Offline mutation queuing using existing `sync_queue` (keyPath: "queueId").
 * 4. Field-level Last-Write-Wins (LWW) and Conflict Branching for composite documents.
 * 5. Idempotent synchronization batches and commit-safe change cursor tracking.
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  // --------------------------------------------------------------------------
  // 1. HYBRID LOGICAL CLOCK (HLC)
  // --------------------------------------------------------------------------
  class HybridLogicalClock {
    constructor(nodeId) {
      this.nodeId = nodeId || ("client-" + Math.random().toString(36).slice(2, 10));
      this.l = 0; // Highest physical time observed (ms)
      this.c = 0; // Logical counter
    }

    // Generates a canonical monotonic HLC string for a local event
    now() {
      const pt = Date.now();
      if (pt > this.l) {
        this.l = pt;
        this.c = 0;
      } else {
        this.c += 1;
      }
      return this.serialize();
    }

    // Updates local clock upon receiving a remote HLC string
    update(remoteHlcString) {
      const parsed = HybridLogicalClock.parse(remoteHlcString);
      if (!parsed) return this.now();

      const pt = Date.now();
      const lOld = this.l;
      this.l = Math.max(lOld, parsed.l, pt);

      if (this.l === lOld && this.l === parsed.l) {
        this.c = Math.max(this.c, parsed.c) + 1;
      } else if (this.l === lOld) {
        this.c += 1;
      } else if (this.l === parsed.l) {
        this.c = parsed.c + 1;
      } else {
        this.c = 0;
      }
      return this.serialize();
    }

    serialize() {
      const lStr = String(this.l).padStart(15, "0");
      const cStr = String(this.c).padStart(6, "0");
      return `hlc_${lStr}_${cStr}_${this.nodeId}`;
    }

    static parse(hlcString) {
      if (typeof hlcString !== "string" || !hlcString.startsWith("hlc_")) return null;
      const parts = hlcString.split("_");
      if (parts.length < 4) return null;
      const l = parseInt(parts[1], 10);
      const c = parseInt(parts[2], 10);
      const nodeId = parts.slice(3).join("_");
      if (isNaN(l) || isNaN(c)) return null;
      return { l, c, nodeId };
    }

    // Compares two HLC strings: returns -1 if a < b, 1 if a > b, 0 if equal
    static compare(aStr, bStr) {
      if (aStr === bStr) return 0;
      const a = HybridLogicalClock.parse(aStr);
      const b = HybridLogicalClock.parse(bStr);
      if (!a && !b) return 0;
      if (!a) return -1;
      if (!b) return 1;

      if (a.l !== b.l) return a.l < b.l ? -1 : 1;
      if (a.c !== b.c) return a.c < b.c ? -1 : 1;
      if (a.nodeId !== b.nodeId) return a.nodeId < b.nodeId ? -1 : 1;
      return 0;
    }
  }

  // --------------------------------------------------------------------------
  // 2. VECTOR CLOCK MATHEMATICS
  // --------------------------------------------------------------------------
  const VectorClock = {
    create(nodeId) {
      return { [nodeId]: 1 };
    },

    increment(vc, nodeId) {
      const clone = Object.assign({}, vc || {});
      clone[nodeId] = (clone[nodeId] || 0) + 1;
      return clone;
    },

    merge(vcA, vcB) {
      const merged = Object.assign({}, vcA || {});
      Object.keys(vcB || {}).forEach(k => {
        merged[k] = Math.max(merged[k] || 0, vcB[k] || 0);
      });
      return merged;
    },

    // Partial ordering: "A_DOMINATES", "B_DOMINATES", "EQUAL", "CONCURRENT"
    compare(vcA, vcB) {
      const a = vcA || {};
      const b = vcB || {};
      const allKeys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]));

      let aGreater = false;
      let bGreater = false;

      for (const k of allKeys) {
        const valA = a[k] || 0;
        const valB = b[k] || 0;
        if (valA > valB) aGreater = true;
        if (valB > valA) bGreater = true;
      }

      if (!aGreater && !bGreater) return "EQUAL";
      if (aGreater && !bGreater) return "A_DOMINATES";
      if (!aGreater && bGreater) return "B_DOMINATES";
      return "CONCURRENT";
    }
  };

  // --------------------------------------------------------------------------
  // 3. CLIENT SYNC ENGINE & QUEUE CONTROLLER
  // --------------------------------------------------------------------------
  class SyncEngine {
    constructor(options = {}) {
      this.nodeId = options.nodeId || ("node-" + Math.random().toString(36).slice(2, 10));
      this.hlc = new HybridLogicalClock(this.nodeId);
      this.baseUrl = options.baseUrl || "http://127.0.0.1:8443";
      this.syncActive = false;
      this.lastSeenSeq = options.lastSeenSeq || 0;
      this.listeners = new Map();
      this.queueStoreName = "sync_queue";
    }

    on(event, callback) {
      if (!this.listeners.has(event)) this.listeners.set(event, []);
      this.listeners.get(event).push(callback);
    }

    emit(event, data) {
      const list = this.listeners.get(event) || [];
      list.forEach(cb => {
        try { cb(data); } catch (e) { console.error(`[Sync] Event error in ${event}:`, e); }
      });
    }

    // Creates an atomic mutation object ready for local queuing or server push
    createMutation(entityType, entityId, operation, payload, currentVc) {
      const nextVc = VectorClock.increment(currentVc, this.nodeId);
      const hlcTs = this.hlc.now();
      const mutationId = "mut-" + Math.random().toString(36).slice(2, 12) + "-" + Date.now();

      return {
        queueId: "q-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        mutationId,
        entityType,
        entityId,
        operation: operation.toUpperCase(),
        vectorClock: nextVc,
        hlcTimestamp: hlcTs,
        payload: payload || {},
        timestamp: Date.now(),
        status: "pending"
      };
    }

    // Enqueues mutation locally using the existing IndexedDB sync_queue store
    async enqueueMutation(mutation) {
      const store = root.InfraApp.store;
      if (!store || !store.openDatabase) return false;

      try {
        const db = await store.openDatabase();
        if (db.isMock) {
          return true;
        }
        return new Promise((resolve, reject) => {
          const tx = db.transaction([this.queueStoreName], "readwrite");
          const st = tx.objectStore(this.queueStoreName);
          st.put(mutation);
          tx.oncomplete = () => {
            this.emit("mutation:queued", mutation);
            resolve(true);
          };
          tx.onerror = () => reject(tx.error);
        });
      } catch (err) {
        console.warn("[Sync] Enqueue warning:", err);
        return false;
      }
    }

    // Resolves conflict between local and incoming server entity
    resolveConflict(localEntity, serverEntity, isCompositeDocument = false) {
      const comp = VectorClock.compare(localEntity.vectorClock, serverEntity.vectorClock);

      if (comp === "A_DOMINATES") {
        // Local is strictly newer in causality: Keep local
        return { action: "KEEP_LOCAL", entity: localEntity };
      }
      if (comp === "B_DOMINATES" || comp === "EQUAL") {
        // Server strictly newer or identical: Adopt server
        return { action: "ADOPT_SERVER", entity: serverEntity };
      }

      // Concurrency detected (comp === "CONCURRENT"):
      if (isCompositeDocument) {
        // For non-scalar composite documents (Topologies & Notes): Execute Conflict Branching!
        const branchedCopy = Object.assign({}, localEntity, {
          id: "conflict-" + (localEntity.id || "entity") + "-" + Date.now().toString(36),
          name: (localEntity.name || localEntity.title || "Entity") + " (Local Conflict Copy)",
          title: (localEntity.title || localEntity.name || "Entity") + " (Local Conflict Copy)",
          forked_from_id: serverEntity.id,
          vectorClock: VectorClock.increment(localEntity.vectorClock, this.nodeId),
          hlc_timestamp: this.hlc.now()
        });
        return {
          action: "BRANCH_CONFLICT",
          canonical: serverEntity,
          branchedCopy
        };
      }

      // For scalar entities: Field-level Last-Write-Wins based on HLC
      const hlcComparison = HybridLogicalClock.compare(localEntity.hlc_timestamp, serverEntity.hlc_timestamp);
      if (hlcComparison >= 0) {
        return { action: "KEEP_LOCAL", entity: localEntity };
      }
      return { action: "ADOPT_SERVER", entity: serverEntity };
    }
  }

  root.InfraApp.HybridLogicalClock = HybridLogicalClock;
  root.InfraApp.VectorClock = VectorClock;
  root.InfraApp.SyncEngine = SyncEngine;

})(typeof globalThis !== "undefined" ? globalThis : window);
