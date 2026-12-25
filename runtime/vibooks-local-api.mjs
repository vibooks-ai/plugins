// The Vibooks MCP tools' second transport: the official local Vibooks HTTP API, used when
// vibooks-cli is not installed or cannot run (for example when Windows Smart App Control
// blocks it). It reads only the connection the Vibooks desktop saves for agents
// (VIBOOKS_BASE_URL and VIBOOKS_TOKEN in vibooks-agent.env, or the same two environment
// variables vibooks-cli reads) and talks only to Vibooks on this computer.
import { randomUUID } from "node:crypto";
import http from "node:http";
import https from "node:https";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export const TRANSPORT_NAME = "local_api";
const CLIENT_PROTOCOL = "2";
const AGENT_ID = "vibooks-mcp";
const DEFAULT_BASE_URL = "http://127.0.0.1:26170";
const AGENT_ENV_FILE = "vibooks-agent.env";
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost"]);
const NO_PROTOCOL_PATHS = new Set(["/", "/health", "/api/health", "/api/discovery"]);
const READ_ONLY_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const CREDENTIAL_HEADERS = new Set(["authorization", "proxy-authorization"]);
// Headers that set the connection or the message framing; the plugin sets these itself.
const FRAMING_HEADERS = new Set([
  "connection", "content-length", "expect", "host", "keep-alive", "proxy-connection",
  "te", "trailer", "transfer-encoding", "upgrade",
]);
const HTTP_TOKEN_PATTERN = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const PATH_PARAMETER_PATTERN = /\{([^}]+)\}/g;

/** A problem the caller can fix (bad input, missing connection); shown as the tool's error. */
export class LocalApiError extends Error {
  constructor(message) {
    super(message);
    this.name = "LocalApiError";
  }
}

// ---------------------------------------------------------------------------------------
// Connection

/** Where the Vibooks desktop saves the agent connection, in the order vibooks-cli reads. */
export function agentEnvPaths(env = process.env) {
  const roots = [];
  if (nonEmpty(env.APPDATA)) roots.push(join(env.APPDATA, "vibooks"));
  const home = nonEmpty(env.HOME) ? env.HOME : process.platform === "win32" ? null : homedir();
  if (home) {
    roots.push(join(nonEmpty(env.XDG_CONFIG_HOME) ? env.XDG_CONFIG_HOME : join(home, ".config"), "vibooks"));
  }
  return roots.map((root) => join(root, AGENT_ENV_FILE));
}

/** Parses the private env-file format the desktop writes (KEY=value, optional quotes). */
export function parseEnvFile(text) {
  const values = {};
  for (const line of String(text).split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 0) continue;
    let value = trimmed.slice(separator + 1).trim();
    if (value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0]) {
      value = value.slice(1, -1);
    }
    values[trimmed.slice(0, separator).trim()] = value;
  }
  return values;
}

/**
 * The address and token to use. VIBOOKS_BASE_URL and VIBOOKS_TOKEN from the environment
 * win, as with vibooks-cli; otherwise the saved vibooks-agent.env. A saved token is sent
 * only to the address it was saved for, and only to Vibooks on this computer.
 */
export async function loadConnection(env = process.env) {
  const envBase = nonEmpty(env.VIBOOKS_BASE_URL) ? env.VIBOOKS_BASE_URL.trim() : null;
  const envToken = nonEmpty(env.VIBOOKS_TOKEN) ? env.VIBOOKS_TOKEN.trim() : null;
  if (envToken) {
    return makeConnection(envBase ?? DEFAULT_BASE_URL, envToken, "environment");
  }
  for (const path of agentEnvPaths(env)) {
    let text;
    try {
      text = await readFile(path, "utf8");
    } catch {
      continue;
    }
    const values = parseEnvFile(text);
    const token = nonEmpty(values.VIBOOKS_TOKEN) ? values.VIBOOKS_TOKEN.trim() : null;
    if (!token) continue;
    const savedBase = nonEmpty(values.VIBOOKS_BASE_URL) ? values.VIBOOKS_BASE_URL.trim() : DEFAULT_BASE_URL;
    if (envBase && loopbackOrigin(envBase) !== loopbackOrigin(savedBase)) {
      throw new LocalApiError(
        `The saved Vibooks agent token belongs to ${loopbackOrigin(savedBase)}, so it is not sent to ${loopbackOrigin(envBase)}. ` +
          "Unset VIBOOKS_BASE_URL, or quit and reopen Vibooks so it saves a token for that address.",
      );
    }
    return makeConnection(savedBase, token, AGENT_ENV_FILE);
  }
  throw new LocalApiError(
    "No Vibooks agent token was found. Keep the Vibooks desktop app running; if it is already running, " +
      "ask the person to quit and reopen it (it saves a fresh local agent token when it starts), then try again. " +
      "Never ask the person for a token in chat.",
  );
}

function makeConnection(baseUrl, token, source) {
  return { origin: loopbackOrigin(baseUrl), token, source };
}

/** The origin of a Vibooks address on this computer; anything else is refused. */
export function loopbackOrigin(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new LocalApiError(`The Vibooks address ${JSON.stringify(raw)} is not a valid URL.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new LocalApiError("The Vibooks address must use http or https.");
  }
  if (url.username || url.password) {
    throw new LocalApiError("The Vibooks address must not contain a user name or password.");
  }
  if (!LOOPBACK_HOSTS.has(url.hostname.toLowerCase())) {
    throw new LocalApiError(
      `The plugin calls the Vibooks API only on this computer (127.0.0.1 or localhost), not ${url.hostname}. ` +
        "Use vibooks-cli to reach Vibooks on another computer.",
    );
  }
  return url.origin;
}

// ---------------------------------------------------------------------------------------
// Requests

/** One request to the local Vibooks API. Never follows a redirect; never echoes the token. */
export async function apiRequest(connection, method, path, { query, headers, body } = {}) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    throw new LocalApiError(`Invalid Vibooks API path ${JSON.stringify(path)}.`);
  }
  const url = new URL(path, `${connection.origin}/`);
  if (url.origin !== connection.origin) {
    throw new LocalApiError(`Invalid Vibooks API path ${JSON.stringify(path)}.`);
  }
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null) continue;
    url.searchParams.append(key, String(value));
  }
  const requestHeaders = { accept: "application/json", "x-agent-id": AGENT_ID };
  if (!NO_PROTOCOL_PATHS.has(url.pathname)) {
    requestHeaders["x-vibooks-client-protocol"] = CLIENT_PROTOCOL;
    if (connection.token) requestHeaders.authorization = `Bearer ${connection.token}`;
  }
  for (const [key, value] of Object.entries(headers ?? {})) {
    requestHeaders[key.toLowerCase()] = String(value);
  }
  let payload;
  if (body !== undefined) {
    payload = typeof body === "string" ? body : JSON.stringify(body);
    requestHeaders["content-type"] ??= "application/json";
  }
  let response;
  try {
    response = await sendDirect(url, method, requestHeaders, payload,
      positiveInteger(process.env.VIBOOKS_MCP_TIMEOUT_MS, 60_000));
  } catch (error) {
    const reason = error?.code ?? error?.name ?? "error";
    throw new LocalApiError(
      `Vibooks is not reachable at ${connection.origin} (${reason}). Keep the Vibooks desktop app running, then try again.`,
    );
  }
  if (response.status >= 300 && response.status < 400) {
    throw new LocalApiError(`Vibooks answered a redirect (${response.status}); redirects are refused.`);
  }
  const text = redact(response.text, connection.token);
  return { ok: response.ok, status: response.status, body: tryParseJson(text) ?? text };
}

// Requests go straight to Vibooks on this computer with a fresh agent of their own: never
// through an HTTP proxy (Node's NODE_USE_ENV_PROXY / --use-env-proxy would route the global
// fetch, and with it the token, through HTTP_PROXY), and never following a redirect.
function sendDirect(url, method, headers, payload, timeoutMs) {
  const transport = url.protocol === "https:" ? https : http;
  const agent = new transport.Agent({ keepAlive: false });
  return new Promise((resolve, reject) => {
    const sent = { ...headers };
    if (payload !== undefined) sent["content-length"] = String(Buffer.byteLength(payload));
    const request = transport.request(url, { method, headers: sent, agent }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({
        ok: response.statusCode >= 200 && response.statusCode < 300,
        status: response.statusCode,
        text: Buffer.concat(chunks).toString("utf8"),
      }));
      response.on("error", reject);
    });
    request.setTimeout(timeoutMs, () => request.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" })));
    request.on("error", reject);
    if (payload !== undefined) request.write(payload);
    request.end();
  });
}

async function getJson(connection, path, query) {
  const response = await apiRequest(connection, "GET", path, { query });
  if (!response.ok || !isPlainObject(response.body)) {
    throw new LocalApiError(`GET ${path} answered ${response.status}: ${describeBody(response.body)}`);
  }
  return response.body;
}

async function getAllItems(connection, path, query) {
  const items = [];
  let cursor = null;
  for (let page = 0; page < 1000; page += 1) {
    const body = await getJson(connection, path, { limit: "500", ...query, ...(cursor ? { cursor } : {}) });
    items.push(...(Array.isArray(body.items) ? body.items : []));
    cursor = typeof body.page?.next_cursor === "string" ? body.page.next_cursor : null;
    if (!cursor) return items;
  }
  throw new LocalApiError(`pagination for ${path} exceeded 1000 pages`);
}

// ---------------------------------------------------------------------------------------
// Operations, from the self-describing API

/** Every operation /api/discovery lists, with the alias vibooks-cli gives it. */
export async function loadOperations(connection) {
  const discovery = await getJson(connection, "/api/discovery");
  const required = discovery.required_client_protocol;
  if (required !== undefined && String(required) !== CLIENT_PROTOCOL) {
    throw new LocalApiError(
      `This Vibooks needs client protocol ${required}; this plugin speaks ${CLIENT_PROTOCOL}. Update Vibooks and the plugin.`,
    );
  }
  const operations = [];
  for (const endpoint of Array.isArray(discovery.endpoints) ? discovery.endpoints : []) {
    for (const operation of Array.isArray(endpoint.operations) ? endpoint.operations : []) {
      const method = String(operation.method ?? "").toUpperCase();
      if (!method || typeof endpoint.path !== "string") continue;
      operations.push({
        alias: operationAlias(method, endpoint.path),
        method,
        path: endpoint.path,
        summary: endpoint.summary ?? "",
        required_headers: Array.isArray(operation.required_headers) ? operation.required_headers : [],
        required_scope: operation.required_scope ?? null,
        request_schema: operation.request_schema ?? null,
        response_schema: operation.response_schema ?? null,
      });
    }
  }
  return operations;
}

/** The alias vibooks-cli derives from an operation's method and path. */
export function operationAlias(method, path) {
  const source = `${String(method).toLowerCase()} ${path}`;
  let output = "";
  let previousWasDash = false;
  let previousLowercase = false;
  for (const character of source) {
    if (/^[A-Za-z0-9]$/.test(character)) {
      const isUpper = character >= "A" && character <= "Z";
      if (isUpper && previousLowercase && output !== "" && !previousWasDash) output += "-";
      output += character.toLowerCase();
      previousWasDash = false;
      previousLowercase = (character >= "a" && character <= "z") || (character >= "0" && character <= "9");
    } else {
      if (output !== "" && !previousWasDash) output += "-";
      previousWasDash = true;
      previousLowercase = false;
    }
  }
  return output.replace(/^-+|-+$/g, "");
}

// Vibooks names a path parameter book_id in discovery and bookId in the OpenAPI document that
// vibooks-cli reads. The plugin takes either spelling on both ways.
const snakeCase = (name) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const camelCase = (name) => name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const snakeCaseParameters = (path) => path.replace(/\{(\w+)\}/g, (_, name) => `{${snakeCase(name)}}`);

/** A route or selector with its path parameters spelled as vibooks-cli knows them. */
export function camelCaseParameters(route) {
  return route.replace(/\{(\w+)\}/g, (_, name) => `{${camelCase(name)}}`);
}

/** The values under the names that the template uses; every other name stays, to be refused. */
export function matchPathNames(template, values) {
  const names = [...String(template ?? "").matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  return Object.fromEntries(
    Object.entries(values ?? {}).map(([key, value]) => {
      const name = names.find((candidate) => snakeCase(candidate) === snakeCase(key));
      return [name !== undefined && !Object.hasOwn(values, name) ? name : key, value];
    }),
  );
}

export function resolveOperation(operations, { selector, method, route } = {}) {
  const selectorText = nonEmpty(selector) ? selector.trim() : null;
  if (selectorText) {
    const byAlias = operations.find((operation) => operation.alias === selectorText.toLowerCase());
    if (byAlias) return byAlias;
    const match = /^(\S+)\s+(\S.*)$/.exec(selectorText);
    if (match) {
      const found = findByMethodPath(operations, match[1], match[2].trim());
      if (found) return found;
    }
    throw new LocalApiError(`operation ${selectorText} not found`);
  }
  if (!nonEmpty(method)) throw new LocalApiError("missing operation selector: pass an alias or method + route");
  if (!nonEmpty(route)) throw new LocalApiError("missing route: pass an alias or method + route");
  const found = findByMethodPath(operations, method, route.trim());
  if (!found) throw new LocalApiError(`operation ${method.toUpperCase()} ${route.trim()} not found`);
  return found;
}

function findByMethodPath(operations, method, path) {
  const upper = method.toUpperCase();
  const wanted = snakeCaseParameters(path);
  return operations.find((operation) => operation.method === upper && snakeCaseParameters(operation.path) === wanted);
}

// ---------------------------------------------------------------------------------------
// Tools

export const apiTools = {
  async vibooks_readiness(connection) {
    const health = await apiRequest(connection, "GET", "/api/health");
    const discovery = await apiRequest(connection, "GET", "/api/discovery");
    const token = await apiRequest(connection, "GET", "/api/settings/tokens/current");
    const license = await apiRequest(connection, "GET", "/api/license/status");
    const entitlements = await apiRequest(connection, "GET", "/api/entitlements");
    const books = await apiRequest(connection, "GET", "/v1/books");
    const bookTasks = [];
    if (books.ok && Array.isArray(books.body?.items)) {
      for (const book of books.body.items) {
        if (typeof book?.id !== "string") continue;
        const tasks = await apiRequest(connection, "GET", `/v1/books/${encodeURIComponent(book.id)}/tasks`);
        bookTasks.push({
          book_id: book.id,
          name: book.name ?? null,
          ok: tasks.ok,
          open_tasks: tasks.ok && Array.isArray(tasks.body?.items) ? tasks.body.items : tasks.body,
        });
      }
    }
    const protocol = discovery.ok ? discovery.body?.required_client_protocol : null;
    const protocolOk = discovery.ok && (protocol === undefined || String(protocol) === CLIENT_PROTOCOL);
    return {
      ok: health.ok && protocolOk && token.ok,
      health: summary(health),
      client_protocol: { ok: protocolOk, required: protocol ?? null, sent: CLIENT_PROTOCOL },
      token: summary(token),
      license: summary(license),
      entitlements: summary(entitlements),
      books: summary(books),
      book_tasks: bookTasks,
    };
  },

  async vibooks_desktop_status(connection) {
    const health = await apiRequest(connection, "GET", "/api/health");
    return {
      ok: health.ok,
      health: summary(health),
      note: "Without vibooks-cli the plugin sees only the local service's health, not the desktop process details.",
    };
  },

  async vibooks_license_status(connection) {
    return summary(await apiRequest(connection, "GET", "/api/license/status"));
  },

  async vibooks_ops(connection, args) {
    if (nonEmpty(args.tag)) {
      throw new LocalApiError("Filtering by tag needs vibooks-cli; filter with search instead.");
    }
    const search = nonEmpty(args.search) ? args.search.trim().toLowerCase() : null;
    const method = nonEmpty(args.method) ? args.method.trim().toUpperCase() : null;
    const operations = (await loadOperations(connection)).filter((operation) => {
      if (method && operation.method !== method) return false;
      if (!search) return true;
      return `${operation.alias} ${operation.method} ${operation.path} ${operation.summary}`.toLowerCase().includes(search);
    });
    return {
      count: operations.length,
      operations: operations.map(({ alias, method: m, path, summary: s }) => ({ alias, method: m, path, summary: s })),
    };
  },

  async vibooks_describe(connection, args) {
    const operation = resolveOperation(await loadOperations(connection), args);
    const described = await apiRequest(connection, "GET", "/v1/describe", {
      query: { route: operation.path, method: operation.method },
    });
    return { ...operation, describe: described.ok ? described.body : summary(described) };
  },

  async vibooks_schemas(connection, args) {
    const body = await getJson(connection, "/v1/schemas");
    const search = nonEmpty(args.search) ? args.search.trim().toLowerCase() : null;
    const items = (Array.isArray(body.items) ? body.items : []).filter(
      (item) => !search || `${item.name ?? ""} ${item.description ?? ""}`.toLowerCase().includes(search),
    );
    return { count: items.length, items };
  },

  async vibooks_schema(connection, args) {
    return getJson(connection, `/v1/schemas/${encodeURIComponent(args.name)}`);
  },

  async vibooks_verify(connection, args) {
    return verifyBook(connection, args);
  },

  async vibooks_invoke(connection, args) {
    const operation = resolveOperation(await loadOperations(connection), args);
    if (!READ_ONLY_METHODS.has(operation.method) && args.confirmMutation !== true) {
      throw new LocalApiError(
        `Operation ${operation.method} ${operation.path} is not read-only. ` +
          "Set confirmMutation=true only after the user authorizes the intended Vibooks write and the payload has been reviewed.",
      );
    }
    const path = fillPath(operation.path, args.path);
    const headers = checkedHeaders(args.headers);
    const names = new Set(operation.required_headers.map((header) => String(header).split(":")[0].trim().toLowerCase()));
    if (names.has("idempotency-key") && headers["idempotency-key"] === undefined) {
      headers["idempotency-key"] = randomUUID();
    }
    if (names.has("x-request-id") && headers["x-request-id"] === undefined) {
      headers["x-request-id"] = randomUUID();
    }
    const hasBody = Object.prototype.hasOwnProperty.call(args, "body");
    const response = await apiRequest(connection, operation.method, path, {
      query: stringPairs(args.query, "query"),
      headers,
      body: hasBody ? args.body : undefined,
    });
    return args.includeStatus === false ? response.body : { status: response.status, ok: response.ok, body: response.body };
  },
};

function fillPath(template, values) {
  const pairs = matchPathNames(template, stringPairs(values, "path"));
  const used = new Set();
  const filled = template.replace(PATH_PARAMETER_PATTERN, (_, name) => {
    if (pairs[name] === undefined || pairs[name] === "") {
      throw new LocalApiError(`missing path parameter ${name}`);
    }
    if (pairs[name] === "." || pairs[name] === "..") {
      throw new LocalApiError(`path parameter ${name} cannot be "${pairs[name]}"`);
    }
    used.add(name);
    return encodeURIComponent(pairs[name]);
  });
  const unknown = Object.keys(pairs).filter((name) => !used.has(name));
  if (unknown.length > 0) {
    throw new LocalApiError(`unknown path parameter ${unknown.join(", ")} for ${template}`);
  }
  return filled;
}

function stringPairs(pairs, label) {
  if (pairs === undefined || pairs === null) return {};
  if (!isPlainObject(pairs)) throw new LocalApiError(`${label} must be an object.`);
  const output = {};
  for (const [key, value] of Object.entries(pairs)) {
    if (value === undefined || value === null) continue;
    output[key] = String(value);
  }
  return output;
}

function checkedHeaders(headers) {
  const output = {};
  for (const [key, value] of Object.entries(stringPairs(headers, "headers"))) {
    if (!HTTP_TOKEN_PATTERN.test(key)) {
      throw new LocalApiError(`Header name ${JSON.stringify(key)} is not a valid HTTP header name.`);
    }
    if (CREDENTIAL_HEADERS.has(key.toLowerCase())) {
      throw new LocalApiError(`Do not pass ${key} manually; the plugin applies the saved Vibooks agent token.`);
    }
    if (FRAMING_HEADERS.has(key.toLowerCase())) {
      throw new LocalApiError(`Do not pass ${key}; the plugin sets the connection and message framing itself.`);
    }
    output[key.toLowerCase()] = value;
  }
  return output;
}

// ---------------------------------------------------------------------------------------
// verify: the same checks and report as `vibooks-cli verify --json`

async function verifyBook(connection, args) {
  const book = encodeURIComponent(args.bookId);
  const asOf = args.asOf;
  const bookBody = await getJson(connection, `/v1/books/${book}`);
  const trialBalance = await getJson(connection, `/v1/books/${book}/reports/trial-balance`, { as_of: asOf });
  const rows = Array.isArray(trialBalance.rows) ? trialBalance.rows : null;
  if (!rows) throw new LocalApiError("trial balance response is missing rows");
  const total = rows.find((row) => row?.code === "TOTAL");
  if (!total) throw new LocalApiError("trial balance response is missing TOTAL row");
  const debitBalance = requiredString(total, "debit_balance");
  const creditBalance = requiredString(total, "credit_balance");
  const expectedBalances = (args.expectedAccountBalances ?? []).map((item) => expectedAccountBalance(rows, item));
  const netByAccount = new Map();
  for (const row of rows) {
    if (typeof row?.account_id === "string" && typeof row.net === "string") netByAccount.set(row.account_id, row.net);
  }

  const reports = [
    {
      name: "trial_balance",
      ok: minorUnits(debitBalance) === minorUnits(creditBalance),
      debit_balance: debitBalance,
      credit_balance: creditBalance,
    },
  ];
  const balanceSheet = await getJson(connection, `/v1/books/${book}/reports/balance-sheet`, { as_of: asOf });
  reports.push({ name: "balance_sheet", ok: true, row_count: rowCount(balanceSheet) });
  if (args.dateFrom && args.dateTo) {
    const period = { date_from: args.dateFrom, date_to: args.dateTo };
    const income = await getJson(connection, `/v1/books/${book}/reports/income-statement`, period);
    reports.push({ name: "income_statement", ok: true, row_count: rowCount(income) });
    const cashFlow = await getJson(connection, `/v1/books/${book}/reports/cash-flow`, period);
    reports.push({ name: "cash_flow", ok: true, row_count: rowCount(cashFlow) });
  }

  const accounts = await getAllItems(connection, `/v1/books/${book}/accounts`, {
    view: "banking",
    sort_by: "code",
    sort_dir: "asc",
  });
  const lines = await getAllItems(connection, `/v1/books/${book}/bank-lines`, { sort_by: "statement_date" });
  const reconciliations = await getAllItems(connection, `/v1/books/${book}/reconciliations`, {});
  const statementAccounts = statementAccountChecks(accounts, lines, reconciliations, netByAccount, asOf);
  const tasks = await getJson(connection, `/v1/books/${book}/tasks`);

  const allOk = (items) => items.every((item) => item.ok === true);
  return {
    ok: allOk(reports) && allOk(expectedBalances) && allOk(statementAccounts),
    book: bookBody,
    as_of: asOf,
    reports,
    expected_account_balances: expectedBalances,
    statement_accounts: statementAccounts,
    advisory_tasks: Array.isArray(tasks.items) ? tasks.items : [],
  };
}

function expectedAccountBalance(rows, item) {
  const separator = item.indexOf("=");
  const identifier = separator < 0 ? "" : item.slice(0, separator).trim();
  if (identifier === "") throw new LocalApiError(`expected NAME=VALUE, got ${item}`);
  const expected = item.slice(separator + 1);
  const row = rows.find((candidate) => candidate?.account_id === identifier || candidate?.code === identifier);
  if (!row) throw new LocalApiError(`account ${identifier} not found in trial balance`);
  const actual = requiredString(row, "net");
  return { account: identifier, expected, actual, ok: minorUnits(expected) === minorUnits(actual) };
}

function statementAccountChecks(accounts, lines, reconciliations, netByAccount, asOf) {
  const checks = [];
  for (const account of accounts) {
    const accountId = typeof account?.id === "string" ? account.id : null;
    if (!accountId) continue;
    const accountLines = lines.filter(
      (line) => line?.account_id === accountId && typeof line.statement_date === "string" && line.statement_date <= asOf,
    );
    const unmatched = accountLines.filter((line) => line.status === "unmatched").length;
    const latestStatementDate = accountLines.map((line) => line.statement_date).sort().at(-1) ?? null;
    const runs = reconciliations.filter(
      (run) => run?.account_id === accountId && typeof run.statement_date === "string" && run.statement_date <= asOf,
    );
    const needingReview = runs.filter(needsReview).map((run) => ({
      id: stringOrNull(run.id),
      statement_date: stringOrNull(run.statement_date),
      review_reasons: run.review_reasons ?? [],
    }));
    const latest = runs.filter((run) => !needsReview(run)).reduce(
      (best, run) => (best === null || compareKeys(sortKey(run), sortKey(best)) > 0 ? run : best),
      null,
    );

    const rawLedger = netByAccount.get(accountId) ?? "0.00";
    const ledgerMinor = statementMinor(account, rawLedger);
    const snapshotLedger = typeof latest?.ledger_balance === "string" ? minorUnits(latest.ledger_balance) : null;
    const snapshotDifference = typeof latest?.difference === "string" ? minorUnits(latest.difference) : null;
    const snapshotUnmatched = Number.isInteger(latest?.unmatched_count) && latest.unmatched_count >= 0 ? latest.unmatched_count : 0;
    const activityAfter =
      typeof latest?.statement_date === "string" &&
      accountLines.some((line) => line.statement_date > latest.statement_date);

    let ok;
    let reason;
    if (accountLines.length === 0 && ledgerMinor === 0n && latest === null) {
      [ok, reason] = [true, "no_activity"];
    } else if (unmatched > 0) {
      [ok, reason] = [false, "unmatched_statement_lines"];
    } else if (latest !== null) {
      const status = typeof latest.status === "string" ? latest.status : "open";
      const completed = status === "completed" && snapshotDifference === 0n && snapshotUnmatched === 0;
      if (!completed) [ok, reason] = [false, "reconciliation_open_or_unbalanced"];
      else if (activityAfter) [ok, reason] = [false, "statement_activity_after_latest_reconciliation"];
      else if (snapshotLedger !== ledgerMinor) [ok, reason] = [false, "ledger_balance_changed_after_latest_reconciliation"];
      else [ok, reason] = [true, "reconciled"];
    } else if (needingReview.length > 0) {
      [ok, reason] = [false, "reconciliation_needs_review"];
    } else {
      [ok, reason] = [false, "missing_reconciliation_snapshot"];
    }

    checks.push({
      account_id: accountId,
      code: typeof account.code === "string" ? account.code : "-",
      name: typeof account.name === "string" ? account.name : "-",
      statement_account_kind: statementKind(account),
      ledger_balance: rawLedger,
      normalized_ledger_balance: minorToText(ledgerMinor),
      imported_statement_line_count: accountLines.length,
      unmatched_statement_line_count: unmatched,
      latest_statement_date: latestStatementDate,
      line_activity_after_latest_reconciliation: activityAfter,
      latest_reconciliation: latest,
      latest_reconciliation_summary: latest && {
        id: stringOrNull(latest.id),
        statement_date: stringOrNull(latest.statement_date),
        status: stringOrNull(latest.status),
        snapshot_ledger_balance: stringOrNull(latest.ledger_balance),
        difference: stringOrNull(latest.difference),
        unmatched_count: Number.isInteger(latest.unmatched_count) ? latest.unmatched_count : null,
      },
      reconciliations_needing_review: needingReview,
      ok,
      reason,
    });
  }
  return checks.sort((left, right) => (left.code < right.code ? -1 : left.code > right.code ? 1 : 0));
}

function needsReview(run) {
  return run?.needs_review === true;
}

function sortKey(run) {
  const completed = run.status === "completed" && !needsReview(run) ? 1 : 0;
  return [String(run.statement_date ?? ""), completed, String(run.created_at ?? ""), String(run.id ?? "")];
}

function compareKeys(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] < right[index]) return -1;
    if (left[index] > right[index]) return 1;
  }
  return 0;
}

function statementKind(account) {
  return typeof account.statement_account_kind === "string" ? account.statement_account_kind : "none";
}

function statementMinor(account, raw) {
  const minor = minorUnits(raw);
  return statementKind(account) === "credit_card_liability" ? -minor : minor;
}

/** A decimal amount with at most two places, as minor units (vibooks-cli's rule). */
export function minorUnits(value) {
  const trimmed = String(value).trim();
  const match = /^([+-]?)(\d+)(?:\.(\d{0,2}))?$/.exec(trimmed);
  if (!match) throw new LocalApiError(`invalid amount ${value}`);
  const minor = BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] === "-" ? -minor : minor;
}

function minorToText(minor) {
  const negative = minor < 0n;
  const absolute = negative ? -minor : minor;
  return `${negative ? "-" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}

function rowCount(report) {
  return Array.isArray(report.rows) ? report.rows.length : 0;
}

// ---------------------------------------------------------------------------------------
// Helpers

function summary(response) {
  return { ok: response.ok, status: response.status, body: response.body };
}

function describeBody(body) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
}

function requiredString(object, key) {
  if (typeof object?.[key] !== "string") throw new LocalApiError(`missing ${key}`);
  return object[key];
}

/** Replaces every occurrence of the token, so no answer can carry it back. */
export function redact(text, token) {
  if (!token) return text;
  return String(text).split(token).join("[redacted]");
}

function tryParseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim() !== "";
}

function stringOrNull(value) {
  return typeof value === "string" ? value : null;
}

function positiveInteger(raw, fallback) {
  const value = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
