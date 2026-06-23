import assert from "node:assert/strict";
import test from "node:test";
import { runCpp } from "../lib/server/cppRunner.ts";

test("runs C++ code with cin input", async () => {
  const result = await runCpp({
    code: `#include <iostream>
using namespace std;
int main() { int n; cin >> n; cout << n * 2; return 0; }`,
    stdin: "5\n",
  });

  assert.equal(result.status, "success");
  assert.equal(result.stdout, "10");
  assert.equal(result.stderr, "");
});

test("runs C++ code without input", async () => {
  const result = await runCpp({
    code: `#include <iostream>
int main() { std::cout << "Hello"; return 0; }`,
    stdin: "",
  });

  assert.equal(result.status, "success");
  assert.equal(result.stdout, "Hello");
});

test("returns real compiler stderr for invalid C++", async () => {
  const result = await runCpp({
    code: `#include <iostream>
int main() { std::cout << "broken" return 0; }`,
    stdin: "",
  });

  assert.equal(result.status, "compile_error");
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /error:/i);
});

test("reports a crashed process as a runtime error", async () => {
  const result = await runCpp({
    code: "int main() { volatile int* value = nullptr; *value = 7; return 0; }",
    stdin: "",
  });

  assert.equal(result.status, "runtime_error");
  assert.notEqual(result.exitCode, 0);
});

test("terminates an infinite loop", async () => {
  const result = await runCpp({
    code: "int main() { while (true) {} }",
    executionTimeoutMs: 500,
    stdin: "",
  });

  assert.equal(result.status, "timeout");
  assert.equal(result.timedOut, true);
});
