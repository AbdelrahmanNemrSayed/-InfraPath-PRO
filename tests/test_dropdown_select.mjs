import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const appCode = fs.readFileSync(path.resolve("js/app.js"), "utf8");
const simViewsCode = fs.readFileSync(path.resolve("js/simulator-views.js"), "utf8");
const mainCss = fs.readFileSync(path.resolve("css/main.css"), "utf8");

test("Click event listener guards select elements from click interception", () => {
  assert.ok(
    appCode.includes('event.target.closest("select") || el.tagName === "SELECT"'),
    "Global click listener must return early when clicking a select dropdown so native dropdown opens"
  );
});

test("Change event listener handles switch-learn-lesson cleanly", () => {
  assert.ok(
    appCode.includes('el.dataset.simAction === "switch-learn-lesson"'),
    "Change listener must handle switch-learn-lesson on user selection"
  );
});

test("Learn view dropdown has proper attributes and styling", () => {
  assert.ok(
    simViewsCode.includes('id="simLearnLessonSelect"'),
    "Select must have id for accessibility and label association"
  );
  assert.ok(
    simViewsCode.includes('for="simLearnLessonSelect"'),
    "Label must have for attribute"
  );
  assert.ok(
    mainCss.includes(".sim-learn-dropdown"),
    "main.css must contain styles for .sim-learn-dropdown"
  );
  assert.ok(
    mainCss.includes("appearance: auto"),
    "Dropdown must use native appearance to guarantee system select popup"
  );
});
