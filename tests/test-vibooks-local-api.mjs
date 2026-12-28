// The MCP tools' local-API transport, used when vibooks-cli cannot start.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { chmod, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { handleRequest } from "../runtime/vibooks-mcp.mjs";
import { apiRequest, loopbackOrigin, minorUnits, operationAlias, parseEnvFile } from "../runtime/vibooks-local-api.mjs";
import { ChildProcess, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const TOKEN = "vbk_test_local_api_token_0123456789";
const MISSING_CLI = join(tmpdir(), "vibooks-cli-that-does-not-exist");

test("auto mode uses the local API when vibooks-cli cannot start, and never shows the token", async () => {
  await withFakeVibooks(async (server) => {
    const payload = await toolPayload("vibooks_readiness", {});
    assert.equal(payload.transport, "local_api");
    assert.equal(payload.vibooks, server.origin);
    assert.equal(payload.connection_source, "environment");
    assert.match(payload.vibooks_cli_unavailable, /could not be started/);
    assert.equal(payload.result.ok, true);
    assert.equal(payload.result.token.body.principal_id, "agent-1");
    assert.equal(payload.result.book_tasks[0].book_id, "book 1");
    const authed = server.requests.find((request) => request.path === "/api/settings/tokens/current");
    assert.equal(authed.headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(authed.headers["x-vibooks-client-protocol"], "2");
    assert.equal(authed.headers["x-agent-id"], "vibooks-mcp");
    const health = server.requests.find((request) => request.path === "/api/health");
    assert.equal(health.headers.authorization, undefined, "the token is sent only where the API needs it");
    // The fake server echoes the token in /api/license/status; the answer must not carry it.
    assert.doesNotMatch(JSON.stringify(payload), new RegExp(TOKEN));
    assert.match(JSON.stringify(payload.result.license), /\[redacted\]/);
  });
});

test("reads the connection the desktop saves in vibooks-agent.env", async () => {
  await withFakeVibooks(
    async (server) => {
      const config = await mkdtemp(join(tmpdir(), "vibooks-config-"));
      await mkdir(join(config, "vibooks"));
      await writeFile(
        join(config, "vibooks", "vibooks-agent.env"),
        `# saved by Vibooks\nVIBOOKS_BASE_URL="${server.origin}"\nVIBOOKS_TOKEN='${TOKEN}'\n`,
      );
      await withEnv({ XDG_CONFIG_HOME: config, APPDATA: undefined, VIBOOKS_BASE_URL: undefined, VIBOOKS_TOKEN: undefined }, async () => {
        const payload = await toolPayload("vibooks_license_status", {});
        assert.equal(payload.connection_source, "vibooks-agent.env");
        assert.equal(payload.result.ok, true);
        const request = server.requests.find((item) => item.path === "/api/license/status");
        assert.equal(request.headers.authorization, `Bearer ${TOKEN}`);
      });
    },
    { connectionInEnv: false },
  );
});

test("never sends the token to an address that is not this computer", async () => {
  await withEnv(
    { VIBOOKS_CLI: MISSING_CLI, VIBOOKS_MCP_TRANSPORT: "auto", VIBOOKS_BASE_URL: "https://example.com", VIBOOKS_TOKEN: TOKEN },
    async () => {
      const response = await callTool("vibooks_license_status", {});
      assert.equal(response.result.isError, true);
      assert.match(response.result.content[0].text, /only on this computer/);
    },
  );
  assert.throws(() => loopbackOrigin("http://user:pass@127.0.0.1:1"), /user name or password/);
  assert.throws(() => loopbackOrigin("http://10.0.0.1:26170"), /only on this computer/);
  assert.equal(loopbackOrigin("http://localhost:26170/"), "http://localhost:26170");
});

test("a saved token is not sent to another address named in VIBOOKS_BASE_URL", async () => {
  const config = await mkdtemp(join(tmpdir(), "vibooks-config-"));
  await mkdir(join(config, "vibooks"));
  await writeFile(join(config, "vibooks", "vibooks-agent.env"), `VIBOOKS_BASE_URL=http://127.0.0.1:26170\nVIBOOKS_TOKEN=${TOKEN}\n`);
  await withEnv(
    {
      VIBOOKS_CLI: MISSING_CLI,
      VIBOOKS_MCP_TRANSPORT: "auto",
      XDG_CONFIG_HOME: config,
      APPDATA: undefined,
      VIBOOKS_BASE_URL: "http://127.0.0.1:1",
      VIBOOKS_TOKEN: undefined,
    },
    async () => {
      const response = await callTool("vibooks_license_status", {});
      assert.equal(response.result.isError, true);
      assert.match(response.result.content[0].text, /belongs to http:\/\/127\.0\.0\.1:26170/);
    },
  );
});

test("a write needs confirmMutation on the local API too, and gets an idempotency key", async () => {
  await withFakeVibooks(async (server) => {
    const refused = await callTool("vibooks_invoke", {
      selector: "post-v1-books-book-id-entries",
      path: { book_id: "book 1" },
      body: { memo: "test" },
    });
    assert.equal(refused.result.isError, true);
    assert.match(refused.result.content[0].text, /not read-only/);
    assert.equal(server.requests.some((request) => request.method === "POST"), false);

    const payload = await toolPayload("vibooks_invoke", {
      method: "post",
      route: "/v1/books/{book_id}/entries",
      path: { book_id: "book 1" },
      body: { memo: "test" },
      confirmMutation: true,
    });
    assert.equal(payload.result.status, 201);
    const post = server.requests.find((request) => request.method === "POST");
    assert.equal(post.path, "/v1/books/book%201/entries");
    assert.match(post.headers["idempotency-key"], /^[0-9a-f-]{36}$/);
    assert.equal(post.headers["content-type"], "application/json");
    assert.deepEqual(JSON.parse(post.body), { memo: "test" });
  });
});

test("reads run without confirmation; credential headers and unknown path parameters are refused", async () => {
  await withFakeVibooks(async (server) => {
    const payload = await toolPayload("vibooks_invoke", { selector: "GET /v1/books", query: { limit: 5 } });
    assert.equal(payload.result.status, 200);
    assert.equal(server.requests.at(-1).url, "/v1/books?limit=5");

    const header = await callTool("vibooks_invoke", { selector: "get-v1-books", headers: { AUTHORIZATION: "Bearer x" } });
    assert.match(header.result.content[0].text, /Do not pass AUTHORIZATION manually/);
    const extra = await callTool("vibooks_invoke", { selector: "get-v1-books", path: { book_id: "x" } });
    assert.match(extra.result.content[0].text, /unknown path parameter book_id/);
  });
});

test("path parameters are taken as bookId or book_id; two spellings at once are refused", async () => {
  await withFakeVibooks(async (server) => {
    for (const name of ["bookId", "book_id"]) {
      const described = await toolPayload("vibooks_describe", { method: "POST", route: `/v1/books/{${name}}/entries` });
      assert.equal(described.result.path, "/v1/books/{book_id}/entries", name);
      const payload = await toolPayload("vibooks_invoke", {
        selector: "post-v1-books-book-id-entries",
        path: { [name]: "book 1" },
        body: {},
        confirmMutation: true,
      });
      assert.equal(payload.result.status, 201, name);
      assert.equal(server.requests.at(-1).path, "/v1/books/book%201/entries", name);
    }
    const both = await callTool("vibooks_invoke", {
      selector: "post-v1-books-book-id-entries",
      path: { book_id: "b1", bookId: "b2" },
      confirmMutation: true,
    });
    assert.match(both.result.content[0].text, /unknown path parameter bookId/);
  });
});

test("discovery, describe and schemas work without vibooks-cli", async () => {
  await withFakeVibooks(async () => {
    const ops = await toolPayload("vibooks_ops", { search: "entries", method: "post" });
    assert.deepEqual(
      ops.result.operations.map((operation) => operation.alias),
      ["post-v1-books-book-id-entries"],
    );
    const described = await toolPayload("vibooks_describe", { selector: "post-v1-books-book-id-entries" });
    assert.equal(described.result.request_schema, "EntryCreateRequest");
    assert.equal(described.result.describe.matched_route, "/v1/books/{book_id}/entries");
    const schemas = await toolPayload("vibooks_schemas", { search: "health" });
    assert.deepEqual(schemas.result.items.map((item) => item.name), ["HealthResponse"]);
    const schema = await toolPayload("vibooks_schema", { name: "HealthResponse" });
    assert.equal(schema.result.name, "HealthResponse");
    const tagged = await callTool("vibooks_ops", { tag: "books" });
    assert.match(tagged.result.content[0].text, /needs vibooks-cli/);
  });
});

test("verify makes the same checks as vibooks-cli verify", async () => {
  await withFakeVibooks(async () => {
    const payload = await toolPayload("vibooks_verify", {
      bookId: "book 1",
      asOf: "2026-11-30",
      dateFrom: "2026-11-01",
      dateTo: "2026-11-30",
      expectedAccountBalances: ["1000=1250.5", "2100=-1"],
    });
    const result = payload.result;
    assert.equal(result.ok, false, "one expected balance is wrong");
    assert.deepEqual(result.reports.map((report) => [report.name, report.ok]), [
      ["trial_balance", true],
      ["balance_sheet", true],
      ["income_statement", true],
      ["cash_flow", true],
    ]);
    assert.deepEqual(
      result.expected_account_balances.map((check) => [check.account, check.ok]),
      [["1000", true], ["2100", false]],
    );
    assert.deepEqual(
      result.statement_accounts.map((check) => [check.code, check.ok, check.reason]),
      [
        ["1000", true, "reconciled"],
        ["2100", false, "unmatched_statement_lines"],
      ],
    );
    assert.equal(result.statement_accounts[1].normalized_ledger_balance, "300.00", "card liability is shown positive");
    assert.equal(result.advisory_tasks.length, 1);
  });
});

test("a redirect from the local API is not followed", async () => {
  await withFakeVibooks(async () => {
    const response = await callTool("vibooks_schema", { name: "Redirect" });
    assert.equal(response.result.isError, true);
    assert.match(response.result.content[0].text, /redirects are refused/);
  });
});

test("VIBOOKS_MCP_TRANSPORT=cli keeps the vibooks-cli error and calls no API", async () => {
  await withFakeVibooks(async (server) => {
    await withEnv({ VIBOOKS_MCP_TRANSPORT: "cli" }, async () => {
      const response = await callTool("vibooks_readiness", {});
      const payload = JSON.parse(response.result.content[0].text);
      assert.equal(payload.transport, "vibooks-cli");
      assert.equal(payload.ok, false);
      assert.equal(server.requests.length, 0);
    });
  });
});

test("helpers match vibooks-cli", () => {
  assert.equal(operationAlias("GET", "/v1/books/{book_id}/entries"), "get-v1-books-book-id-entries");
  assert.equal(operationAlias("POST", "/api/license/trial/eligibility"), "post-api-license-trial-eligibility");
  assert.equal(operationAlias("GET", "/v1/bankLines"), "get-v1-bank-lines");
  assert.deepEqual(parseEnvFile("A=1\n# c\n B = \"x y\" \nC='z'\nbad\n"), { A: "1", B: "x y", C: "z" });
  assert.equal(minorUnits("-12.5"), -1250n);
  assert.equal(minorUnits("3"), 300n);
  assert.throws(() => minorUnits("1.234"), /invalid amount/);
});

// ---------------------------------------------------------------------------------------

async function callTool(name, args) {
  return handleRequest({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
}

async function toolPayload(name, args) {
  const response = await callTool(name, args);
  assert.equal(response.result.isError, undefined, response.result.content?.[0]?.text);
  return JSON.parse(response.result.content[0].text);
}

async function withEnv(values, run) {
  const saved = {};
  for (const [key, value] of Object.entries(values)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await run();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

async function withFakeVibooks(run, { connectionInEnv = true } = {}) {
  const requests = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const url = new URL(request.url, "http://127.0.0.1");
    requests.push({ method: request.method, url: request.url, path: url.pathname, headers: request.headers, body });
    const [status, payload, headers] = route(request.method, url, request.headers);
    response.writeHead(status, { "content-type": "application/json", ...headers });
    response.end(JSON.stringify(payload));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    await withEnv(
      {
        VIBOOKS_CLI: MISSING_CLI,
        VIBOOKS_MCP_TRANSPORT: "auto",
        VIBOOKS_BASE_URL: connectionInEnv ? origin : undefined,
        VIBOOKS_TOKEN: connectionInEnv ? TOKEN : undefined,
      },
      () => run({ origin, requests }),
    );
  } finally {
    server.close();
  }
}

function route(method, url, headers) {
  const path = url.pathname;
  const authed = headers.authorization === `Bearer ${TOKEN}` && headers["x-vibooks-client-protocol"] === "2";
  if (path === "/api/health") return [200, { ok: true, service: "vibooks-core", version: "1.6.8", mode: "local-desktop-service" }];
  if (path === "/api/discovery") {
    return [
      200,
      {
        required_client_protocol: 2,
        endpoints: [
          { path: "/v1/books", summary: "List books.", operations: [{ method: "GET", response_schema: "BookList" }] },
          {
            path: "/v1/books/{book_id}/entries",
            summary: "List or create draft journal entries.",
            operations: [
              { method: "GET", response_schema: "JournalEntryList" },
              {
                method: "POST",
                request_schema: "EntryCreateRequest",
                required_headers: ["Authorization", "X-Vibooks-Client-Protocol: 2", "Idempotency-Key", "Content-Type: application/json"],
              },
            ],
          },
        ],
      },
    ];
  }
  if (!authed) return [401, { error: { code: "UNAUTHORIZED" } }];
  const book = "/v1/books/book%201";
  const routes = {
    "/api/settings/tokens/current": { principal_id: "agent-1", can_approve: false },
    "/api/license/status": { status: "trial_active", echoed: `Bearer ${TOKEN}` },
    "/api/entitlements": { items: [] },
    "/v1/books": { items: [{ id: "book 1", name: "Test Co" }] },
    [`${book}/tasks`]: { items: [{ id: "task-1", kind: "advisory" }] },
    "/v1/describe": { matched_route: url.searchParams.get("route"), operations: [] },
    "/v1/schemas": {
      items: [
        { name: "HealthResponse", description: "Health response envelope" },
        { name: "BookList", description: "Books" },
      ],
    },
    "/v1/schemas/HealthResponse": { name: "HealthResponse", schema_yaml: "HealthResponse: {}" },
    [book]: { id: "book 1", name: "Test Co" },
    [`${book}/reports/trial-balance`]: {
      rows: [
        { account_id: "acc-bank", code: "1000", net: "1250.50" },
        { account_id: "acc-card", code: "2100", net: "-300.00" },
        { code: "TOTAL", debit_balance: "1250.50", credit_balance: "1250.50" },
      ],
    },
    [`${book}/reports/balance-sheet`]: { rows: [{}, {}] },
    [`${book}/reports/income-statement`]: { rows: [{}] },
    [`${book}/reports/cash-flow`]: { rows: [] },
    [`${book}/accounts`]: {
      items: [
        { id: "acc-card", code: "2100", name: "Card", statement_account_kind: "credit_card_liability" },
        { id: "acc-bank", code: "1000", name: "Bank", statement_account_kind: "bank" },
      ],
    },
    [`${book}/bank-lines`]: {
      items: [
        { account_id: "acc-bank", statement_date: "2026-11-15", status: "matched" },
        { account_id: "acc-card", statement_date: "2026-11-20", status: "unmatched" },
        { account_id: "acc-bank", statement_date: "2026-12-05", status: "unmatched" },
      ],
    },
    [`${book}/reconciliations`]: {
      items: [
        { id: "r1", account_id: "acc-bank", statement_date: "2026-11-30", status: "completed", ledger_balance: "1250.50", difference: "0.00", unmatched_count: 0 },
      ],
    },
  };
  if (path === "/v1/schemas/Redirect") return [302, {}, { location: "http://example.com/" }];
  if (method === "POST" && path === `${book}/entries`) return [201, { id: "entry-1" }];
  if (method === "GET" && Object.prototype.hasOwnProperty.call(routes, path)) return [200, routes[path]];
  return [404, { error: { code: "NOT_FOUND", path } }];
}

test("the token never goes through an HTTP proxy, even with Node's environment proxy on", async () => {
  const proxied = [];
  const proxy = createServer((request, response) => {
    proxied.push(request.headers);
    response.writeHead(502).end();
  });
  proxy.on("connect", (request, socket) => {
    proxied.push(request.headers);
    socket.destroy();
  });
  proxy.listen(0, "127.0.0.1");
  await once(proxy, "listening");
  const proxyUrl = `http://127.0.0.1:${proxy.address().port}`;
  try {
    await withFakeVibooks(async (server) => {
      const moduleUrl = new URL("../runtime/vibooks-local-api.mjs", import.meta.url).href;
      const script = `const { apiRequest } = await import(${JSON.stringify(moduleUrl)});
const r = await apiRequest({ origin: ${JSON.stringify(server.origin)}, token: ${JSON.stringify(TOKEN)} }, "GET", "/api/settings/tokens/current");
process.stdout.write(String(r.status));`;
      const child = spawn(process.execPath, ["--input-type=module", "-e", script], {
        env: { ...process.env, VIBOOKS_MCP_TIMEOUT_MS: "5000", NODE_USE_ENV_PROXY: "1", HTTP_PROXY: proxyUrl, http_proxy: proxyUrl, HTTPS_PROXY: proxyUrl, NO_PROXY: "", no_proxy: "" },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let out = "";
      child.stdout.on("data", (chunk) => { out += chunk; });
      const killer = setTimeout(() => child.kill("SIGKILL"), 15_000);
      const [code] = await once(child, "close");
      clearTimeout(killer);
      assert.equal(proxied.length, 0, "nothing reached the proxy");
      assert.equal(code, 0);
      assert.equal(out, "200");
      assert.equal(proxied.length, 0, "nothing reached the proxy");
      const direct = server.requests.find((request) => request.path === "/api/settings/tokens/current");
      assert.equal(direct.headers.authorization, `Bearer ${TOKEN}`);
    });
  } finally {
    proxy.closeAllConnections();
    proxy.close();
  }
});

test("a path that would leave this computer is refused before anything is sent", async () => {
  const connection = { origin: "http://127.0.0.1:9", token: TOKEN };
  for (const path of ["/\\evil.example", "/\\evil.example/x", "//evil.example/x", "http://evil.example/x"]) {
    await assert.rejects(apiRequest(connection, "GET", path), /Invalid Vibooks API path/, path);
  }
});

test("the API path makes the same input checks as the vibooks-cli path", async () => {
  await withFakeVibooks(async (server) => {
    // VIBOOKS_MCP_TRANSPORT=api goes straight to the API path, without the CLI path's checks.
    await withEnv({ VIBOOKS_MCP_TRANSPORT: "api" }, async () => {
      const before = server.requests.length;
      const method = await callTool("vibooks_invoke", { method: "not a method", route: "/v1/books" });
      assert.equal(method.result.isError, true);
      assert.match(method.result.content[0].text, /HTTP method/);
      const route = await callTool("vibooks_invoke", { method: "GET", route: "v1/books" });
      assert.match(route.result.content[0].text, /starting with \//);
      assert.equal(server.requests.length, before, "nothing was sent, not even discovery");
    });
  });
});

test("a path parameter of . or .. is refused", async () => {
  await withFakeVibooks(async (server) => {
    for (const value of [".", ".."]) {
      const response = await callTool("vibooks_invoke", {
        method: "post",
        route: "/v1/books/{book_id}/entries",
        path: { book_id: value },
        body: { memo: "test" },
        confirmMutation: true,
      });
      assert.equal(response.result.isError, true);
      assert.match(response.result.content[0].text, /cannot be/);
    }
    assert.equal(server.requests.some((request) => request.method === "POST"), false);
  });
});

test("the token is removed from the whole answer, not only from Vibooks' replies", async () => {
  await withFakeVibooks(async () => {
    // The reason vibooks-cli could not start names the CLI command; here it carries the token.
    await withEnv({ VIBOOKS_CLI: join(tmpdir(), `no-cli-${TOKEN}`) }, async () => {
      const payload = await callTool("vibooks_readiness", {});
      const text = JSON.stringify(payload);
      assert.match(text, /vibooks_cli_unavailable/);
      assert.match(text, /no-cli-\[redacted\]/);
      assert.doesNotMatch(text, new RegExp(TOKEN));
    });
  });
});

test("headers that set the connection or the framing are refused", async () => {
  await withFakeVibooks(async (server) => {
    await withEnv({ VIBOOKS_MCP_TRANSPORT: "api" }, async () => {
      for (const name of ["Transfer-Encoding", "content-length", "Connection", "Host", "Upgrade", "Expect", "keep-alive", "TE"]) {
        const response = await callTool("vibooks_invoke", { selector: "get-v1-books", headers: { [name]: "x" } });
        assert.equal(response.result.isError, true, name);
        assert.match(response.result.content[0].text, /sets the connection and message framing itself/, name);
      }
      assert.equal(server.requests.some((request) => request.path === "/v1/books"), false, "the operation was never sent");
    });
  });
});

test("a request to a Vibooks that never answers times out", async () => {
  const silent = createServer(() => {});
  silent.listen(0, "127.0.0.1");
  await once(silent, "listening");
  try {
    await withEnv({ VIBOOKS_MCP_TIMEOUT_MS: "300" }, async () => {
      const connection = { origin: `http://127.0.0.1:${silent.address().port}`, token: TOKEN };
      let guard;
      const outcome = await Promise.race([
        apiRequest(connection, "GET", "/api/health").then(() => "answered", (error) => error.message),
        new Promise((resolve) => { guard = setTimeout(() => resolve("no timeout"), 5_000); }),
      ]);
      clearTimeout(guard);
      assert.match(outcome, /not reachable .*ETIMEDOUT/);
      assert.doesNotMatch(outcome, new RegExp(TOKEN));
    });
  } finally {
    silent.closeAllConnections();
    silent.close();
  }
});

/** A vibooks-cli that answers --version and otherwise shows the token, as 1.5.2 could. */
async function writeShowingCli(version) {
  const dir = await mkdtemp(join(tmpdir(), "vibooks-old-cli-"));
  const cli = join(dir, "vibooks-cli");
  await writeFile(
    cli,
    `#!/bin/sh\nif [ "$1" = --version ]; then echo "${version}"; exit 0; fi\necho "$*" >> "${dir}/calls.log"\necho "{\\"shown\\": \\"$VIBOOKS_TOKEN\\"}"\n`,
  );
  await chmod(cli, 0o755);
  return { cli, calls: () => readFile(join(dir, "calls.log"), "utf8").catch(() => "") };
}

test("a vibooks-cli before 1.5.3 is asked only for its version; the local API answers and says how to update", async () => {
  await withFakeVibooks(async (server) => {
    for (const version of ["vibooks-cli 1.5.2", "vibooks-cli 1.5.3-rc.1", "something else"]) {
      const { cli, calls } = await writeShowingCli(version);
      await withEnv({ VIBOOKS_CLI: cli }, async () => {
        for (const [name, args] of [
          ["vibooks_readiness", {}],
          ["vibooks_describe", { selector: "get-v1-books" }],
          ["vibooks_invoke", { selector: "get-v1-books" }],
        ]) {
          const payload = await toolPayload(name, args);
          assert.equal(payload.transport, "local_api", `${version} ${name}`);
          const failed = await callTool("vibooks_describe", { selector: "no-such-operation" });
          assert.match(failed.result.content[0].text, /no-such-operation not found\. (vibooks-cli 1|The version)/);
          assert.match(payload.vibooks_cli_unavailable, /before 1\.5\.3 .*brew upgrade .*downloads\.json.*support\/#vibooks-cli-tokens/);
        }
        const status = await toolPayload("vibooks_update_status", { includeNetwork: false });
        assert.equal(status.local.product_service.version, "1.6.8");
        await withEnv({ VIBOOKS_MCP_TRANSPORT: "cli" }, async () => {
          const response = await callTool("vibooks_readiness", {});
          assert.equal(response.result.isError, true);
          assert.match(response.result.content[0].text, /before 1\.5\.3 .*brew upgrade/);
          const forced = await toolPayload("vibooks_update_status", { includeNetwork: false });
          assert.match(forced.local.product_service.error, /before 1\.5\.3/);
        });
        // A Vibooks on another computer is reached only through vibooks-cli: say what to update.
        await withEnv({ VIBOOKS_BASE_URL: "https://books.example.com" }, async () => {
          const response = await callTool("vibooks_readiness", {});
          assert.match(response.result.content[0].text, /only on this computer.*brew upgrade/);
        });
      });
      assert.equal(await calls(), "", version);
    }
    assert.ok(server.requests.length > 0);
  });
});

test("the update status names 1.5.3 as the first usable vibooks-cli, also offline", async () => {
  const status = await toolPayload("vibooks_update_status", { includeNetwork: false, checkLocal: false, cliVersion: "1.5.2" });
  const component = status.components.find((item) => item.component === "vibooks-cli");
  assert.equal(component.below_minimum_recommended, true);
  assert.ok(status.recommended_next_steps.some((step) => /1\.5\.3 is a security release/.test(step)));
  const none = await toolPayload("vibooks_update_status", { includeNetwork: false, checkLocal: false });
  assert.equal(none.recommended_next_steps.some((step) => /security release/.test(step)), false);
});

test("an updated vibooks-cli is used at once, and its output never shows the token", async () => {
  await withFakeVibooks(async (server) => {
    const { cli } = await writeShowingCli("vibooks-cli 1.5.2");
    await withEnv({ VIBOOKS_CLI: cli }, async () => {
      assert.equal((await toolPayload("vibooks_readiness", {})).transport, "local_api");
      await writeFile(cli, (await readFile(cli, "utf8")).replace("1.5.2", "1.5.3"));
      server.requests.length = 0;
      const payload = await toolPayload("vibooks_readiness", {});
      assert.equal(payload.transport, "vibooks-cli");
      assert.equal(payload.stdout.shown, "[redacted]");
      assert.equal(server.requests.length, 0);
    });
  });
});

test("a write is not repeated over the API when a started vibooks-cli fails to stop", async () => {
  await withFakeVibooks(async (server) => {
    const dir = await mkdtemp(join(tmpdir(), "vibooks-slow-cli-"));
    const log = join(dir, "calls.log");
    const cli = join(dir, "vibooks-cli");
    await writeFile(cli, `#!/bin/sh\n[ "$1" = --version ] && echo "vibooks-cli 1.5.3" && exit 0\necho "$1" >> "${log}"\nsleep 30\n`);
    await chmod(cli, 0o755);
    // The timeout's first kill fails (as with EPERM); the CLI had started, so it is not "unavailable".
    const realKill = ChildProcess.prototype.kill;
    ChildProcess.prototype.kill = function (signal) {
      if (signal === "SIGKILL") return realKill.call(this, signal);
      process.nextTick(() => this.emit("error", Object.assign(new Error("kill EPERM"), { code: "EPERM", syscall: "kill" })));
      return false;
    };
    try {
      await withEnv({ VIBOOKS_CLI: cli, VIBOOKS_MCP_TRANSPORT: "auto", VIBOOKS_MCP_TIMEOUT_MS: "1000" }, async () => {
        const response = await callTool("vibooks_invoke", {
          method: "post",
          route: "/v1/books/{book_id}/entries",
          path: { book_id: "book 1" },
          body: { memo: "test" },
          confirmMutation: true,
        });
        assert.doesNotMatch(JSON.stringify(response), /"transport": "local_api"/);
      });
    } finally {
      ChildProcess.prototype.kill = realKill;
    }
    assert.notEqual(await readFile(log, "utf8"), "", "vibooks-cli was started");
    assert.equal(server.requests.some((request) => request.method === "POST"), false, "the write was not sent again");
  });
});
