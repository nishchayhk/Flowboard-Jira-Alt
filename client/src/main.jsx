import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import {
  LayoutGrid,
  List,
  CalendarDays,
  BarChart3,
  Users,
  Plus,
  Search,
  LogOut,
  Layers,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Flag,
  X,
  Menu,
  Activity,
  FolderKanban,
} from "lucide-react";
import "./style.css";
const STATUSES = [
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["review", "In review"],
  ["done", "Done"],
];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const TYPES = ["task", "bug", "story"];
const getId = (v) => v?._id ?? v ?? "";
const initials = (s) =>
  (s || "?")
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
const dateStr = (d) => (d ? d.slice(0, 10) : "");
const cap = (s) =>
  s?.replaceAll("_", " ").replace(/^./, (x) => x.toUpperCase());
async function request(path, token, method = "GET", body) {
  const r = await fetch("/api" + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (r.status === 204) return;
  const data = await r
    .json()
    .catch(() => ({ error: "Invalid server response" }));
  if (!r.ok) {
    const e = new Error(data.error || `Request failed (${r.status})`);
    e.status = r.status;
    throw e;
  }
  return data;
}
function App() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("flowboard-session"));
    } catch {
      return null;
    }
  });
  function login(s) {
    sessionStorage.setItem("flowboard-session", JSON.stringify(s));
    setSession(s);
  }
  const logout = useCallback(() => {
    sessionStorage.removeItem("flowboard-session");
    setSession(null);
  }, []);
  return session ? (
    <WorkspaceApp session={session} logout={logout} />
  ) : (
    <Auth onLogin={login} />
  );
}
function Auth({ onLogin }) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(
        await request(
          "/auth/" + mode,
          null,
          "POST",
          Object.fromEntries(new FormData(e.currentTarget)),
        ),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <section className="auth-art">
        <Brand />
        <div>
          <div className="eyebrow">WORK TOGETHER. SHIP BETTER.</div>
          <h1>
            Make progress
            <br />
            visible.
          </h1>
          <p>
            A focused workspace for planning, collaborating and delivering great
            work.
          </p>
          <div className="mock">
            <span>PRODUCT LAUNCH</span>
            <div className="mock-cols">
              {STATUSES.slice(0, 3).map(([s, l], i) => (
                <div key={s}>
                  <small>{l}</small>
                  {Array.from({ length: 3 - i }, (_, n) => (
                    <div key={n} className="mock-task">
                      <i />
                      <b />
                      <em />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <small>FLOWBOARD / TEAM OPERATING SYSTEM</small>
      </section>
      <section className="auth-main">
        <div className="auth-form">
          <div className="eyebrow">YOUR WORKSPACE</div>
          <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p>
            {mode === "login"
              ? "Sign in to continue to Flowboard."
              : "Start organizing your team’s work."}
          </p>
          <form onSubmit={submit}>
            {mode === "register" && (
              <Field label="Full name">
                <input
                  name="name"
                  required
                  maxLength={80}
                  autoComplete="name"
                />
              </Field>
            )}
            <Field label="Email address">
              <input
                name="email"
                type="email"
                required
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>
            <Field label="Password">
              <input
                name="password"
                type="password"
                minLength={mode === "register" ? 10 : 1}
                required
                placeholder="Your password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
            </Field>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <button className="primary full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>
          <p>
            {mode === "login"
              ? "New to Flowboard?"
              : "Already have an account?"}{" "}
            <button
              className="link"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <Layers size={22} />
      </span>
      <span>
        flowboard<span className="brand-dot">.</span>
        <small>TEAM WORKSPACE</small>
      </span>
    </div>
  );
}
function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Modal({ title, close, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    function key(e) {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const list = ref.current?.querySelectorAll(
          'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
        );
        if (!list?.length) return;
        const first = list[0],
          last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [close]);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className={"modal " + (wide ? "wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function WorkspaceApp({ session, logout }) {
  const { token, user } = session;
  const [workspaces, setWorkspaces] = useState([]),
    [wid, setWid] = useState(""),
    [projects, setProjects] = useState([]),
    [pid, setPid] = useState(""),
    [data, setData] = useState(null),
    [tab, setTab] = useState("Board"),
    [query, setQuery] = useState(""),
    [priority, setPriority] = useState("all"),
    [sprintFilter, setSprintFilter] = useState("all"),
    [modal, setModal] = useState(null),
    [error, setError] = useState(""),
    [connected, setConnected] = useState(false),
    [mobile, setMobile] = useState(false);
  const activePid = useRef("");
  activePid.current = pid;
  const close = useCallback(() => setModal(null), []);
  useEffect(() => {
    document.title = data?.project?.name
      ? `${tab} · ${data.project.name} · Flowboard`
      : "Flowboard";
  }, [data?.project?.name, tab]);
  const api = useCallback(
    async (path, method, body) => {
      try {
        return await request(path, token, method, body);
      } catch (e) {
        if (e.status === 401) logout();
        throw e;
      }
    },
    [token, logout],
  );
  const showError = useCallback((e) => setError(e.message), []);
  const loadWorkspaces = useCallback(async () => {
    const ws = await api("/workspaces");
    setWorkspaces(ws);
    setWid((old) => (ws.some((w) => w._id === old) ? old : ws[0]?._id || ""));
  }, [api]);
  const loadProjects = useCallback(
    async (w) => {
      const ps = await api(`/workspaces/${w}/projects`);
      setProjects(ps);
      setPid((old) => (ps.some((p) => p._id === old) ? old : ps[0]?._id || ""));
    },
    [api],
  );
  const refresh = useCallback(
    async (p) => {
      if (!p) return;
      const d = await api(`/projects/${p}`);
      if (activePid.current === p) setData(d);
    },
    [api],
  );
  useEffect(() => {
    loadWorkspaces().catch(showError);
  }, [loadWorkspaces]);
  useEffect(() => {
    setData(null);
    setProjects([]);
    setPid("");
    if (wid) loadProjects(wid).catch(showError);
  }, [wid, loadProjects]);
  useEffect(() => {
    setData(null);
    setSprintFilter("all");
    setQuery("");
    setPriority("all");
    if (pid) refresh(pid).catch(showError);
  }, [pid, refresh]);
  useEffect(() => {
    if (!pid) return;
    const s = io({ auth: { token } });
    const join = () =>
      s.emit("project:join", pid, (ack) => {
        setConnected(!!ack?.ok);
        if (ack?.ok) refresh(pid).catch(showError);
      });
    s.on("connect", join);
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", () => setConnected(false));
    s.on("project:changed", (e) => {
      if (e.projectId === pid) refresh(pid).catch(showError);
    });
    const timer = setInterval(() => refresh(pid).catch(showError), 30000);
    return () => {
      clearInterval(timer);
      s.disconnect();
      setConnected(false);
    };
  }, [pid, token, refresh]);
  const workspace = workspaces.find((w) => w._id === wid);
  const role = workspace?.members.find((m) => getId(m.user) === user._id)?.role;
  const manage = ["owner", "admin"].includes(role);
  const base = `/projects/${pid}`;
  const issues = data?.issues || [];
  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    const projectKey = data?.project?.key || "";
    return issues.filter(
      (i) =>
        (!search ||
          `${projectKey}-${i.number} ${i.title} ${i.description || ""}`
            .toLowerCase()
            .includes(search)) &&
        (priority === "all" || i.priority === priority) &&
        (sprintFilter === "all" ||
          (sprintFilter === "backlog"
            ? !i.sprint
            : getId(i.sprint) === sprintFilter)),
    );
  }, [issues, data, query, priority, sprintFilter]);
  async function mutate(path, method, body) {
    const result = await api(path, method, body);
    await refresh(pid);
    return result;
  }
  const nav = [
    ["Board", LayoutGrid],
    ["Backlog", List],
    ["Sprints", CalendarDays],
    ["Insights", BarChart3],
    ["Team", Users],
    ["Activity", Activity],
  ];
  return (
    <div className="shell">
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <Brand />
        <div className="side-label">
          WORKSPACE{" "}
          <button
            className="icon"
            aria-label="New workspace"
            onClick={() => setModal({ kind: "workspace" })}
          >
            <Plus size={17} />
          </button>
        </div>
        <div className="workspace-select">
          <span className="workspace-avatar">{initials(workspace?.name)}</span>
          <select
            aria-label="Workspace"
            value={wid}
            onChange={(e) => setWid(e.target.value)}
          >
            {!wid && <option value="">No workspace</option>}
            {workspaces.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
        <div className="side-label">
          PROJECTS{" "}
          {manage && (
            <button
              className="icon"
              aria-label="New project"
              onClick={() => setModal({ kind: "project" })}
            >
              <Plus size={17} />
            </button>
          )}
        </div>
        {projects.map((p) => (
          <button
            key={p._id}
            className={"side-project " + (pid === p._id ? "active" : "")}
            onClick={() => {
              setPid(p._id);
              setTab("Board");
              setMobile(false);
            }}
          >
            <FolderKanban size={17} />
            {p.name}
          </button>
        ))}
        <div className="side-label">WORK</div>
        {nav.map(([name, Icon]) => (
          <button
            key={name}
            className={"nav " + (tab === name ? "active" : "")}
            onClick={() => {
              setTab(name);
              setMobile(false);
            }}
          >
            <Icon size={18} />
            {name}
          </button>
        ))}
        <div className="user">
          <div className="avatar">{initials(user.name)}</div>
          <div>
            <b>{user.name}</b>
            <small>{role || "Personal account"}</small>
          </div>
          <button className="icon" onClick={logout} aria-label="Sign out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Close menu"
          onClick={() => setMobile(false)}
        />
      )}
      <main>
        <div className="topbar">
          <button
            className="icon mobile-menu"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle menu"
            aria-expanded={mobile}
          >
            <Menu />
          </button>
          <span>
            {workspace?.name || "Workspace"} <span className="slash">/</span>{" "}
            <b>{data?.project.name || "Overview"}</b>
          </span>
          <div className="top-actions">
            <span className="live">
              <i className={connected ? "online" : ""} />
              {connected ? "Live" : "Offline"}
            </span>
            {data && (
              <button
                className="primary"
                onClick={() => setModal({ kind: "issue" })}
              >
                <Plus size={17} /> Create issue
              </button>
            )}
          </div>
        </div>
        <div className="content">
          {error && (
            <div className="error banner" role="alert">
              {error}
              <button
                className="icon"
                onClick={() => setError("")}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {!data ? (
            tab === "Team" && workspace ? (
              <Team
                members={workspace.members}
                manage={manage}
                add={() => setModal({ kind: "member" })}
              />
            ) : (
              <div className="empty">
                <FolderKanban size={44} />
                <h2>
                  {!wid
                    ? "Create your first workspace"
                    : !pid
                      ? "Create your first project"
                      : "Loading project…"}
                </h2>
                <p>Bring your team and tasks together in one place.</p>
                {!wid ? (
                  <button
                    className="primary"
                    onClick={() => setModal({ kind: "workspace" })}
                  >
                    New workspace
                  </button>
                ) : !pid && manage ? (
                  <button
                    className="primary"
                    onClick={() => setModal({ kind: "project" })}
                  >
                    New project
                  </button>
                ) : null}
              </div>
            )
          ) : (
            <>
              <div className="page-head">
                <div>
                  <div className="eyebrow">PROJECT / {data.project.key}</div>
                  <h1>{tab === "Board" ? data.project.name : tab}</h1>
                  <p>
                    {tab === "Board"
                      ? data.project.description ||
                        "Plan, track and deliver work together."
                      : {
                          Backlog: "Prioritize and organize upcoming work.",
                          Sprints: "Plan iterations and track delivery.",
                          Insights: "Understand the progress of your team.",
                          Team: "Manage your workspace collaborators.",
                          Activity: "Follow recent changes in this project.",
                        }[tab]}
                  </p>
                </div>
                <div className="avatars">
                  {data.members.slice(0, 5).map((m) => (
                    <span
                      title={m.user?.name}
                      key={getId(m.user)}
                      className="avatar"
                    >
                      {initials(m.user?.name)}
                    </span>
                  ))}
                </div>
              </div>
              {["Board", "Backlog"].includes(tab) && (
                <>
                  <div className="stats-mini">
                    <span>
                      <b>{data.metrics.total}</b> issues
                    </span>
                    <span>
                      <b>{data.metrics.byStatus.in_progress}</b> in progress
                    </span>
                    <span>
                      <b>{data.metrics.byStatus.done}</b> completed
                    </span>
                    <div className="mini-progress">
                      <i style={{ width: data.metrics.completion + "%" }} />
                    </div>
                    <span aria-label={`${data.metrics.completion}% complete`}>
                      {data.metrics.completion}%
                    </span>
                  </div>
                  <div className="filters">
                    <div className="search">
                      <Search size={17} />
                      <input
                        aria-label="Search issues"
                        placeholder="Search issues…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <select
                      aria-label="Filter by priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      <option value="all">All priorities</option>
                      {PRIORITIES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by sprint"
                      value={sprintFilter}
                      onChange={(e) => setSprintFilter(e.target.value)}
                    >
                      <option value="all">All sprints</option>
                      <option value="backlog">No sprint</option>
                      {data.sprints.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <div className="view-toggle">
                      <button
                        className={tab === "Board" ? "selected" : ""}
                        onClick={() => setTab("Board")}
                        aria-label="Board"
                        aria-pressed={tab === "Board"}
                      >
                        <LayoutGrid size={16} />
                      </button>
                      <button
                        className={tab === "Backlog" ? "selected" : ""}
                        onClick={() => setTab("Backlog")}
                        aria-label="List"
                        aria-pressed={tab === "Backlog"}
                      >
                        <List size={17} />
                      </button>
                    </div>
                  </div>
                </>
              )}
              {tab === "Board" && (
                <Board
                  issues={visible}
                  project={data.project}
                  open={(i) => setModal({ kind: "issue", issue: i })}
                  add={(status) => setModal({ kind: "issue", status })}
                  move={(iid, status) =>
                    mutate(`${base}/issues/${iid}`, "PATCH", { status }).catch(
                      showError,
                    )
                  }
                />
              )}
              {tab === "Backlog" && (
                <Backlog
                  issues={visible}
                  project={data.project}
                  open={(i) => setModal({ kind: "issue", issue: i })}
                />
              )}
              {tab === "Sprints" && (
                <Sprints
                  data={data}
                  manage={manage}
                  add={() => setModal({ kind: "sprint" })}
                  change={(s, status) =>
                    mutate(`${base}/sprints/${s._id}`, "PATCH", {
                      status,
                    }).catch(showError)
                  }
                />
              )}
              {tab === "Insights" && <Insights data={data} />}
              {tab === "Team" && (
                <Team
                  members={data.members}
                  manage={manage}
                  add={() => setModal({ kind: "member" })}
                />
              )}
              {tab === "Activity" && <Events events={data.activity} />}
            </>
          )}
        </div>
      </main>
      {modal && (
        <Modal
          title={
            {
              workspace: "New workspace",
              project: "New project",
              member: "Add team member",
              issue: modal.issue
                ? `${data?.project.key}-${modal.issue.number} · Issue details`
                : "Create issue",
              sprint: "Plan a sprint",
            }[modal.kind]
          }
          close={close}
          wide={modal.kind === "issue"}
        >
          {modal.kind === "issue" && data ? (
            <IssueForm
              key={modal.issue?._id || "new"}
              initial={modal.issue}
              status={modal.status}
              data={data}
              manage={manage}
              api={api}
              base={base}
              save={async (b) => {
                await mutate(
                  modal.issue
                    ? `${base}/issues/${modal.issue._id}`
                    : `${base}/issues`,
                  modal.issue ? "PATCH" : "POST",
                  b,
                );
                close();
              }}
              remove={async () => {
                await mutate(`${base}/issues/${modal.issue._id}`, "DELETE");
                close();
              }}
            />
          ) : (
            <SimpleForm
              kind={modal.kind}
              owner={role === "owner"}
              submit={async (b) => {
                if (modal.kind === "workspace") {
                  const w = await api("/workspaces", "POST", b);
                  await loadWorkspaces();
                  setWid(w._id);
                } else if (modal.kind === "project") {
                  const p = await api(`/workspaces/${wid}/projects`, "POST", b);
                  await loadProjects(wid);
                  setPid(p._id);
                  setTab("Board");
                } else if (modal.kind === "member") {
                  await api(`/workspaces/${wid}/members`, "POST", b);
                  await loadWorkspaces();
                  await refresh(pid);
                } else if (modal.kind === "sprint")
                  await mutate(`${base}/sprints`, "POST", b);
                close();
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
function Board({ issues, project, open, add, move }) {
  return (
    <div className="board">
      {STATUSES.map(([status, label]) => (
        <section
          key={status}
          className="column"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
          }}
          onDrop={(e) => {
            e.preventDefault();
            const iid = e.dataTransfer.getData("text/plain");
            if (issues.some((i) => i._id === iid)) move(iid, status);
          }}
        >
          <header>
            <span className={"status-dot " + status} />
            <b>{label}</b>
            <span className="count">
              {issues.filter((i) => i.status === status).length}
            </span>
            <button
              className="icon"
              aria-label={"Add " + label + " issue"}
              onClick={() => add(status)}
            >
              <Plus size={18} />
            </button>
          </header>
          {issues
            .filter((i) => i.status === status)
            .map((i) => (
              <article
                key={i._id}
                className="issue"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", i._id);
                  e.dataTransfer.effectAllowed = "move";
                }}
              >
                <button className="issue-main" onClick={() => open(i)}>
                  <div className="issue-meta">
                    <span className={"type " + i.type}>{i.type}</span>
                    <span>
                      {project.key}-{i.number}
                    </span>
                  </div>
                  <h3>{i.title}</h3>
                  {i.description && <p>{i.description}</p>}
                  <div className="issue-bottom">
                    <span className={"priority " + i.priority}>
                      <Flag size={13} />
                      {i.priority}
                    </span>
                    {i.points > 0 && (
                      <span className="points">{i.points} pts</span>
                    )}
                    <span
                      className="avatar small"
                      title={i.assignee?.name || "Unassigned"}
                    >
                      {initials(i.assignee?.name)}
                    </span>
                  </div>
                </button>
              </article>
            ))}
          <button className="add-issue" onClick={() => add(status)}>
            <Plus size={15} /> Add issue
          </button>
        </section>
      ))}
    </div>
  );
}
function Backlog({ issues, project, open }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Issue</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Assignee</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((i) => (
            <tr key={i._id}>
              <td>
                <button className="link issue-link" onClick={() => open(i)}>
                  {project.key}-{i.number} <b>{i.title}</b>
                </button>
              </td>
              <td>
                <span className={"status-dot " + i.status} />
                {cap(i.status)}
              </td>
              <td className={"priority " + i.priority}>{cap(i.priority)}</td>
              <td>{i.assignee?.name || "Unassigned"}</td>
              <td>{i.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!issues.length && <p className="muted padded">No issues found.</p>}
    </div>
  );
}
function Sprints({ data, manage, add, change }) {
  return (
    <>
      <div className="section-toolbar">
        {manage && (
          <button className="primary" onClick={add}>
            <Plus size={17} /> New sprint
          </button>
        )}
      </div>
      <div className="sprint-grid">
        {data.sprints.map((s) => {
          const list = data.issues.filter((i) => getId(i.sprint) === s._id),
            done = list.filter((i) => i.status === "done").length;
          return (
            <article className="panel" key={s._id}>
              <div className="spread">
                <span className="eyebrow">{cap(s.status)}</span>
                <CalendarDays size={20} />
              </div>
              <h2>{s.name}</h2>
              <p>{s.goal || "No sprint goal set."}</p>
              <p className="muted">
                {dateStr(s.startDate) || "—"} → {dateStr(s.endDate) || "—"}
              </p>
              <div className="mini-progress">
                <i
                  style={{
                    width: (list.length ? (done / list.length) * 100 : 0) + "%",
                  }}
                />
              </div>
              <p>
                {done} / {list.length} issues completed
              </p>
              {manage && s.status !== "completed" && (
                <button
                  className="secondary"
                  onClick={() =>
                    change(s, s.status === "planned" ? "active" : "completed")
                  }
                >
                  {s.status === "planned" ? "Start sprint" : "Complete sprint"}
                </button>
              )}
            </article>
          );
        })}
      </div>
      {!data.sprints.length && (
        <div className="empty">
          <CalendarDays />
          <h2>No sprints yet</h2>
          <p>Plan your first iteration.</p>
        </div>
      )}
    </>
  );
}
function Insights({ data }) {
  const m = data.metrics;
  return (
    <>
      <div className="metric-grid">
        {[
          ["Total issues", m.total, Layers],
          ["Completed", m.byStatus.done, CheckCircle2],
          ["In progress", m.byStatus.in_progress, Clock],
          [
            "Story points",
            `${m.completedPoints}/${m.totalPoints}`,
            ArrowUpRight,
          ],
        ].map(([l, v, I]) => (
          <article className="panel metric" key={l}>
            <I size={21} />
            <p>{l}</p>
            <strong>{v}</strong>
          </article>
        ))}
      </div>
      <div className="panel chart">
        <h2>Issue distribution</h2>
        {STATUSES.map(([s, l]) => (
          <div className="chart-row" key={s}>
            <span>{l}</span>
            <div className="bar">
              <i
                className={s}
                style={{
                  width: (m.total ? (m.byStatus[s] / m.total) * 100 : 0) + "%",
                }}
              />
            </div>
            <b>{m.byStatus[s]}</b>
          </div>
        ))}
      </div>
    </>
  );
}
function Team({ members, manage, add }) {
  return (
    <>
      <div className="section-toolbar">
        {manage && (
          <button className="primary" onClick={add}>
            <Plus size={17} /> Add member
          </button>
        )}
      </div>
      <div className="panel">
        {members.map((m) => (
          <div className="team-row" key={getId(m.user)}>
            <span className="avatar">{initials(m.user?.name)}</span>
            <div>
              <b>{m.user?.name || "Unknown user"}</b>
              <small>{m.user?.email}</small>
            </div>
            <span className="role">{cap(m.role)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
function Events({ events }) {
  return (
    <div className="panel">
      {events.map((e) => (
        <div className="team-row" key={e._id}>
          <span className="avatar">{initials(e.actor?.name)}</span>
          <div>
            <b>
              {e.actor?.name || "User"} {e.action}
            </b>
            <small>{e.detail}</small>
          </div>
          <time>{new Date(e.createdAt).toLocaleString()}</time>
        </div>
      ))}
      {!events.length && <p className="muted">No recent activity.</p>}
    </div>
  );
}
function SimpleForm({ kind, owner, submit }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await submit(Object.fromEntries(new FormData(e.currentTarget)));
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {kind === "member" ? (
        <>
          <p className="muted">
            The collaborator must already have a Flowboard account.
          </p>
          <Field label="Email">
            <input name="email" type="email" required />
          </Field>
          <Field label="Role">
            <select name="role">
              <option value="member">Member</option>
              {owner && <option value="admin">Admin</option>}
            </select>
          </Field>
        </>
      ) : (
        <>
          <Field label="Name">
            <input name="name" required maxLength={100} />
          </Field>
          {kind === "project" && (
            <>
              <Field label="Project key">
                <input
                  name="key"
                  required
                  minLength={2}
                  maxLength={8}
                  placeholder="PROD"
                />
              </Field>
              <Field label="Description">
                <textarea name="description" rows={3} maxLength={2000} />
              </Field>
            </>
          )}
          {kind === "sprint" && (
            <>
              <Field label="Goal">
                <textarea name="goal" rows={3} maxLength={1000} />
              </Field>
              <div className="form-grid">
                <Field label="Start date">
                  <input name="startDate" type="date" />
                </Field>
                <Field label="End date">
                  <input name="endDate" type="date" />
                </Field>
              </div>
            </>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary full" disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
function IssueForm({ initial, status, data, manage, api, base, save, remove }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [comments, setComments] = useState([]),
    [comment, setComment] = useState("");
  const path = initial ? `${base}/issues/${initial._id}/comments` : null;
  useEffect(() => {
    if (!path) return undefined;
    let active = true;
    setComments([]);
    setError("");
    api(path)
      .then((items) => {
        if (active) setComments(items);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [path, api]);
  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const b = Object.fromEntries(new FormData(e.currentTarget));
          b.points = Number(b.points);
          run(() => save(b));
        }}
      >
        <Field label="Title">
          <input
            name="title"
            defaultValue={initial?.title}
            required
            maxLength={160}
          />
        </Field>
        <Field label="Description">
          <textarea
            name="description"
            defaultValue={initial?.description}
            rows={4}
            maxLength={10000}
          />
        </Field>
        <div className="form-grid">
          <Field label="Status">
            <select
              name="status"
              defaultValue={initial?.status || status || "todo"}
            >
              {STATUSES.map(([s, l]) => (
                <option key={s} value={s}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select
              name="priority"
              defaultValue={initial?.priority || "medium"}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {cap(p)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select name="type" defaultValue={initial?.type || "task"}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {cap(t)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Assignee">
            <select name="assignee" defaultValue={getId(initial?.assignee)}>
              <option value="">Unassigned</option>
              {data.members.map((m) => (
                <option key={getId(m.user)} value={getId(m.user)}>
                  {m.user?.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sprint">
            <select name="sprint" defaultValue={getId(initial?.sprint)}>
              <option value="">Backlog</option>
              {data.sprints
                .filter(
                  (s) =>
                    s.status !== "completed" ||
                    s._id === getId(initial?.sprint),
                )
                .map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Story points">
            <input
              name="points"
              type="number"
              min="0"
              max="100"
              step="1"
              defaultValue={initial?.points || 0}
              required
            />
          </Field>
          <Field label="Due date">
            <input
              type="date"
              name="dueDate"
              defaultValue={dateStr(initial?.dueDate)}
            />
          </Field>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="spread">
          {initial && manage && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                if (confirm("Delete this issue and its comments?")) run(remove);
              }}
            >
              Delete issue
            </button>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save issue"}
          </button>
        </div>
      </form>
      {initial && (
        <div className="comments">
          <h3>Comments</h3>
          {comments.map((c) => (
            <div key={c._id} className="comment">
              <b>{c.author?.name || "User"}</b>
              <small>{new Date(c.createdAt).toLocaleString()}</small>
              <p>{c.body}</p>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const c = await api(path, "POST", { body: comment });
                setComments((old) => [...old, c]);
                setComment("");
              });
            }}
          >
            <Field label="Write a comment">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
                maxLength={4000}
                rows={2}
              />
            </Field>
            <button className="secondary" disabled={busy || !comment.trim()}>
              Post comment
            </button>
          </form>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
