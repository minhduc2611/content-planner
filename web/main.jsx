import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { createRoot } from 'react-dom/client';
import { mix, lines, key } from './mix.js';
import { api } from './api.js';
import { preview } from './draft.js';
import { PLAN, TASK_IDS, RULES, GUT, reel, dayOf, phaseOf, outlierRatio, mixFor } from './playbook.js';


const build = p => mix(p.niche.trim() || 'my niche', lines(p.subs), lines(p.formats), lines(p.angles));

function Auth({ onAuthed }) {
  const mode = location.hash === '#signup' ? 'signup' : 'login'; // sign-up is hidden: open /#signup to make the first account
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try { onAuthed(await api('/' + mode, { email, password }, 'POST')); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <form className="auth" onSubmit={submit}>
      <h1>Content Planner</h1>
      <h2>{mode === 'login' ? 'Log in' : 'Sign up'}</h2>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="password">Password <small>(at least 8 characters)</small></label>
      <input id="password" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      <div className="bar">
        <button className="primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
      </div>
    </form>
  );
}

function Root() {
  const [user, setUser] = useState(undefined); // undefined = checking, null = logged out
  useEffect(() => { api('/me').then(setUser).catch(() => setUser(null)); }, []);
  if (user === undefined) return <p>Loading…</p>;
  if (!user) return <Auth onAuthed={setUser} />;
  return <App user={user} onLogout={() => api('/logout', {}, 'POST').finally(() => setUser(null))} onExpired={() => setUser(null)} />;
}

// Hash routes (#/, #/library, #/projects/:id) so Back/refresh work without a router or server changes
const useRoute = () => {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const m = hash.match(/^#\/projects\/(\d+)(?:\/(playbook|calendar|drafts))?$/);
  if (m) return { page: m[2] ?? 'project', id: Number(m[1]) };
  return { page: hash === '#/library' ? 'library' : 'projects' };
};

function App({ user, onLogout, onExpired }) {
  const route = useRoute();
  const isAdmin = user.role === 'admin';
  return (
    <>
      <div className="bar" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0 }}><a href="#/" className="home">Content Planner</a></h1>
        <nav className="bar" style={{ margin: 0 }}>
          <a href="#/">Projects</a>
          <a href="#/library">Formats &amp; angles</a>
          <span className="who">{user.email}{isAdmin && <small> (admin)</small>}</span>
          <button onClick={onLogout}>Log out</button>
        </nav>
      </div>
      {route.page === 'drafts' && <Drafts key={route.id} projectId={route.id} fail={e => (e.status === 401 ? onExpired() : null)} />}
      {route.page === 'calendar' && <Calendar key={route.id} projectId={route.id} fail={e => (e.status === 401 ? onExpired() : null)} />}
      {route.page === 'playbook' && <Playbook key={route.id} projectId={route.id} fail={e => (e.status === 401 ? onExpired() : null)} />}
      {route.page === 'project' && <Planner key={route.id} projectId={route.id} isAdmin={isAdmin} fail={e => (e.status === 401 ? onExpired() : null)} />}
      {route.page === 'library' && <Library isAdmin={isAdmin} onExpired={onExpired} />}
      {route.page === 'projects' && <Projects onExpired={onExpired} />}
    </>
  );
}

const KIND_LABEL = { format: 'Engaging formats', angle: 'Video angles' };

function useGuides(onError) {
  const [guides, setGuides] = useState(null);
  const load = () => api('/guides').then(setGuides).catch(onError);
  useEffect(() => { load(); }, []);
  return [guides, load];
}

function Library({ isAdmin, onExpired }) {
  const [error, setError] = useState('');
  const fail = e => (e.status === 401 ? onExpired() : setError(e.message));
  const [guides, reload] = useGuides(fail);
  const [open, setOpen] = useState(null);
  if (!guides) return error ? <p role="alert" style={{ color: 'crimson' }}>{error}</p> : <p>Loading…</p>;

  return (
    <>
      <h2>Formats &amp; angles</h2>
      <p><small>{isAdmin ? 'You are an admin: click any item to edit it, or add new ones.' : 'Click any item to see how to use it. Admins curate this list.'}</small></p>
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      <div className="grid">
        {Object.keys(KIND_LABEL).map(kind => (
          <div key={kind}>
            <h3>{KIND_LABEL[kind]}</h3>
            <ul className="projects">
              {guides.filter(g => g.kind === kind).map(g => (
                <li key={g.id}><button className="link" onClick={() => setOpen(g)}>{g.name}</button></li>
              ))}
            </ul>
            {isAdmin && <button onClick={() => setOpen({ kind, name: '', description: '', steps: '', examples: '', hooks: '' })}>+ Add {kind}</button>}
          </div>
        ))}
      </div>
      {open && <GuideModal guide={open} isAdmin={isAdmin} fail={fail} onChanged={reload} onClose={() => setOpen(null)} />}
    </>
  );
}

const listOf = text => (text ?? '').split('\n').map(s => s.trim()).filter(Boolean);

function GuideModal({ guide, isAdmin, fail, onChanged, onClose }) {
  const isNew = !guide.id;
  const [editing, setEditing] = useState(isNew);
  const [form, setForm] = useState(guide);
  const [error, setError] = useState('');
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const save = e => {
    e.preventDefault();
    const req = isNew ? api('/guides', form, 'POST') : api('/guides/' + guide.id, form);
    req.then(() => { onChanged?.(); onClose(); }).catch(e => (e.status === 401 ? fail(e) : setError(e.message)));
  };
  const remove = () => {
    if (!confirm(`Delete "${guide.name}" from the library? Projects that use it keep the name.`)) return;
    api('/guides/' + guide.id, {}, 'DELETE').then(() => { onChanged?.(); onClose(); }).catch(e => (e.status === 401 ? fail(e) : setError(e.message)));
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="editor" role="dialog" aria-modal="true" aria-labelledby="g-title" onClick={e => e.stopPropagation()}
        onKeyDown={e => e.key === 'Escape' && onClose()} style={{ overflowY: 'auto' }}>
        <div className="bar" style={{ justifyContent: 'space-between', marginTop: 0 }}>
          <h2 id="g-title" style={{ margin: 0, fontSize: 18 }}>
            <small>{guide.kind === 'format' ? 'Format' : 'Angle'}</small><br />{isNew ? 'New ' + guide.kind : guide.name}
          </h2>
          <span>
            {isAdmin && !editing && <button onClick={() => setEditing(true)}>Edit</button>}{' '}
            <button onClick={onClose} autoFocus={!editing}>Close</button>
          </span>
        </div>

        {!editing ? (
          <div className="guide">
            {guide.description ? <p>{guide.description}</p> : <p><small>No description yet.</small></p>}
            {listOf(guide.steps).length > 0 && <><h3>Step by step</h3><ol>{listOf(guide.steps).map((s, i) => <li key={i}>{s}</li>)}</ol></>}
            {listOf(guide.hooks).length > 0 && <><h3>Hooks</h3><ul>{listOf(guide.hooks).map((s, i) => <li key={i}>{s}</li>)}</ul></>}
            {listOf(guide.examples).length > 0 && <><h3>Video examples</h3><ul>
              {listOf(guide.examples).filter(u => /^https?:\/\//i.test(u)).map((u, i) => <li key={i}><a href={u} target="_blank" rel="noopener noreferrer">{u}</a></li>)}
            </ul></>}
          </div>
        ) : (
          <form onSubmit={save} className="guide-form">
            <label htmlFor="g-name">Name</label>
            <input id="g-name" required value={form.name} onChange={set('name')} autoFocus />
            <label htmlFor="g-desc">Description</label>
            <textarea id="g-desc" value={form.description} onChange={set('description')} style={{ height: 80 }} />
            <label htmlFor="g-steps">Step by step <small>(one per line)</small></label>
            <textarea id="g-steps" value={form.steps} onChange={set('steps')} />
            <label htmlFor="g-hooks">Hooks <small>(one per line)</small></label>
            <textarea id="g-hooks" value={form.hooks} onChange={set('hooks')} style={{ height: 100 }} />
            <label htmlFor="g-ex">Video examples <small>(one link per line, starting with https://)</small></label>
            <textarea id="g-ex" value={form.examples} onChange={set('examples')} style={{ height: 80 }} />
            {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
            <div className="bar">
              <button className="primary">Save</button>
              {!isNew && <button type="button" onClick={remove}>Delete</button>}
              <button type="button" onClick={() => (isNew ? onClose() : (setEditing(false), setForm(guide)))}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// Checkbox list of library items; selected names not in the library (older projects) are kept and shown too
function Picker({ kind, guides, value, onChange, onInfo }) {
  const selected = lines(value);
  const names = guides.filter(g => g.kind === kind).map(g => g.name);
  const all = [...names, ...selected.filter(n => !names.includes(n))];
  const toggle = (name, on) => onChange(all.filter(n => (n === name ? on : selected.includes(n))).join('\n'));
  return (
    <fieldset className="picker">
      <legend>{KIND_LABEL[kind]}</legend>
      {all.map(n => (
        <div key={n} className="pick">
          <label><input type="checkbox" checked={selected.includes(n)} onChange={e => toggle(n, e.target.checked)} /> {n}</label>
          <button type="button" className="info" aria-label={`About ${n}`} onClick={() => onInfo(kind, n)}>ⓘ</button>
        </div>
      ))}
    </fieldset>
  );
}

function Projects({ onExpired }) {
  const [projects, setProjects] = useState(null);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const fail = e => (e.status === 401 ? onExpired() : setError(e.message));

  useEffect(() => { api('/projects').then(setProjects).catch(fail); }, []);

  if (!projects) return error ? <p role="alert" style={{ color: 'crimson' }}>Could not load: {error}</p> : <p>Loading…</p>;

  const create = e => {
    e.preventDefault();
    if (!newName.trim()) return;
    api('/projects', { name: newName }, 'POST').then(p => { location.hash = `#/projects/${p.id}`; }).catch(fail);
  };

  const remove = p => {
    if (!confirm(`Delete project "${p.name}" and all its notes and ticks? This can't be undone.`)) return;
    api('/projects/' + p.id, {}, 'DELETE').then(() => { setProjects(projects.filter(x => x.id !== p.id)); setError(''); }).catch(fail);
  };

  return (
    <>
      <h2>Projects</h2>
      <form className="bar" onSubmit={create}>
        <input placeholder="New project name" value={newName} onChange={e => setNewName(e.target.value)} aria-label="New project name" />
        <button className="primary">+ Create project</button>
      </form>
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      {projects.length === 0 && <p>No projects yet. Create one above.</p>}
      <ul className="projects">
        {projects.map(p => (
          <li key={p.id}>
            <a href={`#/projects/${p.id}`}>{p.name}</a>
            <button onClick={() => remove(p)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Planner({ projectId, isAdmin, fail }) {
  const [guides] = useGuides(e => (e.status === 401 ? fail(e) : null));
  const [info, setInfo] = useState(null); // library item being viewed
  const [inputs, setInputs] = useState(null);
  const [combos, setCombos] = useState([]);
  const [contents, setContents] = useState({}); // key -> { done, noteCount }
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(null); // idea whose notes drawer is open
  const [error, setError] = useState('');
  const base = '/projects/' + projectId;
  const failHere = e => (e.status === 401 ? fail(e) : setError(e.message));

  useEffect(() => {
    api(base).then(p => {
      setInputs({ name: p.name, niche: p.niche, subs: p.subs, formats: p.formats, angles: p.angles });
      setContents(Object.fromEntries(p.contents.map(c => [key(c), c])));
      setCombos(build(p));
    }).catch(failHere);
  }, []);

  if (!inputs || !guides) return error ? <p role="alert" style={{ color: 'crimson' }}>{error} <a href="#/">Back to projects</a></p> : <p>Loading…</p>;

  // Admins edit library items on the Library screen; here everyone just reads them
  const showInfo = (kind, name) => setInfo(guides.find(g => g.kind === kind && g.name === name) ?? { id: -1, kind, name, description: 'This item is no longer in the library.' });

  const patch = (c, change) => setContents(prev => ({ ...prev, [key(c)]: { ...prev[key(c)], ...change } }));

  const mixNow = () => {
    setCombos(build(inputs));
    api(base, inputs).then(() => setError('')).catch(failHere);
  };

  const shuffle = () => {
    const a = [...combos];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    setCombos(a);
  };

  const toggle = (c, checked) => {
    patch(c, { done: checked });
    api(base + '/content', { sub: c.sub, format: c.format, angle: c.angle, done: checked })
      .then(() => setError(''))
      .catch(e => { failHere(e); patch(c, { done: !checked }); }); // roll back the tick if it didn't save
  };

  const downloadCsv = () => {
    const cell = v => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['Sub-niche', 'Format', 'Angle', 'Brief', 'Done'], ...combos.map(c => [c.sub, c.format, c.angle, c.brief, contents[key(c)]?.done ? 'yes' : ''])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = `${inputs.name || 'content-ideas'}.csv`;
    a.click();
  };

  const q = filter.toLowerCase();
  const shown = combos.filter(c => !q || c.brief.toLowerCase().includes(q));
  const nDone = combos.filter(c => contents[key(c)]?.done).length;
  const set = name => e => setInputs({ ...inputs, [name]: e.target.value });
  const field = (name, label, placeholder) => (
    <div>
      <label htmlFor={name}>{label} <small>(one per line)</small></label>
      <textarea id={name} placeholder={placeholder} value={inputs[name]} onChange={set(name)} />
    </div>
  );

  return (
    <>
      <div className="bar" style={{ justifyContent: 'space-between' }}>
        <a href="#/">← All projects</a>
        <span className="bar" style={{ margin: 0 }}>
          <a href={`#/projects/${projectId}/drafts`}>Drafts →</a>
          <a href={`#/projects/${projectId}/calendar`}>Posting calendar →</a>
          <a href={`#/projects/${projectId}/playbook`}>90-day playbook →</a>
        </span>
      </div>
      <div className="grid">
        <div><label htmlFor="pname">Project name</label><input id="pname" value={inputs.name} onChange={set('name')} /></div>
        <div><label htmlFor="niche">Main niche</label><input id="niche" placeholder="e.g. Building on socials" value={inputs.niche} onChange={set('niche')} /></div>
      </div>
      <div className="grid" style={{ marginTop: 12 }}>
        {field('subs', 'Sub-niches', 'e.g.\nMindset\nProduct optimisation\nLife automation')}
        <Picker kind="format" guides={guides} value={inputs.formats} onChange={v => setInputs({ ...inputs, formats: v })} onInfo={showInfo} />
        <Picker kind="angle" guides={guides} value={inputs.angles} onChange={v => setInputs({ ...inputs, angles: v })} onInfo={showInfo} />
      </div>

      <div className="bar">
        <button className="primary" onClick={mixNow}>Mix &amp; save</button>
        <button onClick={shuffle}>Shuffle</button>
        <button onClick={() => setCombos(build(inputs))}>Original order</button>
        <button onClick={downloadCsv}>Download CSV</button>
        <input placeholder="Filter…" value={filter} onChange={e => setFilter(e.target.value)} />
        <span id="count">{shown.length} of {combos.length} ideas · {nDone} done</span>
      </div>
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      {combos.length === 0 && <p>Add your niche and at least one sub-niche, format and angle, then click <b>Mix &amp; save</b>.</p>}
      {combos.length > 0 && <p><small>Click an idea to write drafts for it.</small></p>}

      <div className="wrap"><table>
        <thead><tr><th>Done</th><th>#</th><th>Sub-niche</th><th>Format</th><th>Angle</th><th>Brief</th><th>Drafts</th></tr></thead>
        <tbody>
          {shown.map((c, i) => {
            const st = contents[key(c)] ?? {};
            return (
              <tr key={key(c)} className={`idea ${st.done ? 'done' : ''}`} onClick={() => setOpen(c)}>
                <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label="Mark done" checked={!!st.done} onChange={e => toggle(c, e.target.checked)} /></td>
                <td>{i + 1}</td><td>{c.sub}</td>
                <td><button className="link" onClick={e => { e.stopPropagation(); showInfo('format', c.format); }}>{c.format}</button></td>
                <td><button className="link" onClick={e => { e.stopPropagation(); showInfo('angle', c.angle); }}>{c.angle}</button></td>
                <td><button className="link" onClick={e => { e.stopPropagation(); setOpen(c); }}>{c.brief}</button></td>
                <td>{st.noteCount ? `📝 ${st.noteCount}` : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>

      {info && <GuideModal guide={info} isAdmin={false} fail={fail} onClose={() => setInfo(null)} />}
      {open && <NotesDrawer base={base} idea={open} fail={failHere} onCount={noteCount => patch(open, { noteCount })} onClose={() => setOpen(null)} />}
    </>
  );
}

const Source = ({ id }) => <a className="src" href={reel(id)} target="_blank" rel="noopener noreferrer">source</a>;
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Pick an idea (and optionally a day), create an empty draft on it, then open it
function NewDraft({ ideas, day, onDay, create, label }) {
  const [idea, setIdea] = useState('');
  const submit = e => { e.preventDefault(); const i = ideas[Number(idea)]; create(i, day).then(n => n && setIdea('')); };
  return (
    <>
      <form className="bar" onSubmit={submit}>
        <select aria-label="Idea" required value={idea} onChange={e => setIdea(e.target.value)} style={{ flex: '1 1 260px', minWidth: 0 }}>
          <option value="" disabled>Pick an idea for a new draft…</option>
          {ideas.map((i, n) => <option key={key(i)} value={n}>{i.brief}</option>)}
        </select>
        <input type="date" aria-label="Post on" value={day} onChange={e => onDay(e.target.value)} style={{ width: 'auto', flex: 'none' }} />
        <button className="primary" disabled={!ideas.length}>{label}</button>
      </form>
      {!ideas.length && <p><small>Add sub-niches, formats and angles on the project page first.</small></p>}
    </>
  );
}

// Loads a project (with its drafts) and gives the pages below the shared draft actions
function useDrafts(projectId, fail) {
  const base = '/projects/' + projectId;
  const [p, setP] = useState(null);
  const [open, setOpen] = useState(null); // { idea, noteId } for the notes drawer
  const [error, setError] = useState('');
  const failHere = e => (e.status === 401 ? fail(e) : setError(e.message));
  const load = () => api(base).then(x => { setP(x); setError(''); }).catch(failHere);
  useEffect(() => { load(); }, []);
  const ideas = p ? build(p) : [];
  const ideaOf = d => ideas.find(i => key(i) === key(d)) ?? { ...d, brief: `${d.format} video: ${d.angle} on ${d.sub}` };
  const write = (path, body, method) => api(base + path, body, method).then(r => { load(); return r; }).catch(failHere);
  return {
    base, p, ideas, ideaOf, error, open, setOpen,
    reschedule: (d, postOn) => {
      setP(x => ({ ...x, drafts: x.drafts.map(y => (y.id === d.id ? { ...y, postOn } : y)) }));
      return api(`${base}/notes/${d.id}`, { postOn }).catch(failHere).finally(load); // a failed move snaps back
    },
    posted: (d, done) => write('/content', { sub: d.sub, format: d.format, angle: d.angle, done }),
    create: (idea, postOn) => write('/notes', { sub: idea.sub, format: idea.format, angle: idea.angle, postOn }, 'POST')
      .then(n => { if (n) setOpen({ idea, noteId: n.id }); return n; }),
    drawer: open && <NotesDrawer base={base} idea={open.idea} initialId={open.noteId} fail={failHere} onCount={() => {}} onClose={() => { setOpen(null); load(); }} />,
    gate: !p && (error ? <p role="alert" style={{ color: 'crimson' }}>{error} <a href="#/">Back to projects</a></p> : <p>Loading…</p>),
  };
}

function DraftChip({ d, ctx, today, onDragEnd }) {
  return (
    <div className={`cal-chip ${d.done ? 'done' : d.postOn && d.postOn < today ? 'late' : ''}`} draggable
      onDragStart={e => { e.dataTransfer.setData('text/plain', String(d.id)); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={onDragEnd}>
      <input type="checkbox" checked={d.done} aria-label="Posted" title="Posted" onChange={e => ctx.posted(d, e.target.checked)} />
      <button className="link" title={ctx.ideaOf(d).brief} onClick={() => ctx.setOpen({ idea: ctx.ideaOf(d), noteId: d.id })}>{d.preview}</button>
    </div>
  );
}

const DRAFT_FILTERS = [['all', 'All'], ['upcoming', 'Coming up'], ['unscheduled', 'Not scheduled'], ['late', 'Late'], ['posted', 'Posted']];

function Drafts({ projectId, fail }) {
  const ctx = useDrafts(projectId, fail);
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');
  const [day, setDay] = useState('');
  if (ctx.gate) return ctx.gate;
  const today = todayIso();
  const test = {
    all: () => true, posted: d => d.done, unscheduled: d => !d.postOn && !d.done,
    upcoming: d => d.postOn >= today && !d.done, late: d => d.postOn && d.postOn < today && !d.done,
  };
  const words = q.toLowerCase();
  const shown = ctx.p.drafts.filter(test[show]).filter(d => !words || `${d.preview} ${ctx.ideaOf(d).brief}`.toLowerCase().includes(words));
  const count = id => ctx.p.drafts.filter(test[id]).length;

  return (
    <>
      <p><a href={`#${ctx.base}`}>← {ctx.p.name}</a> · <a href={`#${ctx.base}/calendar`}>Posting calendar</a></p>
      <h2 style={{ marginBottom: 4 }}>Drafts</h2>
      <p><small>Every draft in this project, newest edit first. Click one to edit it.</small></p>
      <NewDraft ideas={ctx.ideas} day={day} onDay={setDay} create={ctx.create} label="New draft" />
      {ctx.error && <p role="alert" style={{ color: 'crimson' }}>{ctx.error}</p>}
      <div className="bar" role="tablist">
        {DRAFT_FILTERS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={show === id} className={show === id ? 'primary' : ''} onClick={() => setShow(id)}>{label} ({count(id)})</button>
        ))}
        <input placeholder="Search drafts…" aria-label="Search drafts" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {shown.length === 0 && <p><small>{ctx.p.drafts.length ? 'No drafts match.' : 'No drafts yet. Pick an idea above to write your first one.'}</small></p>}
      <ul className="notes">
        {shown.map(d => (
          <li key={d.id} className="draft-row">
            <DraftChip d={d} ctx={ctx} today={today} />
            <div className="draft-meta">
              <small>{ctx.ideaOf(d).brief}</small>
              <span className="bar" style={{ margin: 0 }}>
                <input type="date" aria-label="Post on" style={{ width: 'auto' }} value={d.postOn} onChange={e => ctx.reschedule(d, e.target.value)} />
                <small>edited {when(d.updatedAt)}</small>
              </span>
            </div>
          </li>
        ))}
      </ul>
      {ctx.drawer}
    </>
  );
}

// Month grid of drafts by post date. A draft's tick is its idea's "done", the same tick as on the ideas table.
function Calendar({ projectId, fail }) {
  const ctx = useDrafts(projectId, fail);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState(todayIso());
  const [over, setOver] = useState(null); // drop target being dragged over: a day, or '' for "Not scheduled"
  if (ctx.gate) return ctx.gate;

  // Drag a draft onto a day to (re)schedule it, or onto "Not scheduled" to clear its date
  const dropZone = target => ({
    onDragOver: e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== target) setOver(target); },
    onDrop: e => {
      e.preventDefault();
      setOver(null);
      const d = ctx.p.drafts.find(x => x.id === Number(e.dataTransfer.getData('text/plain')));
      if (d && d.postOn !== target) ctx.reschedule(d, target);
    },
  });

  const today = todayIso();
  const byDay = {};
  for (const d of ctx.p.drafts) if (d.postOn) (byDay[d.postOn] ??= []).push(d);
  const unscheduled = ctx.p.drafts.filter(d => !d.postOn);
  const upcoming = ctx.p.drafts.filter(d => d.postOn >= today).length;

  const first = (month.getDay() + 6) % 7; // Monday-first grid
  const inMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((first + inMonth) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - first + 1));
  const shift = n => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const chip = d => <DraftChip key={d.id} d={d} ctx={ctx} today={today} onDragEnd={() => setOver(null)} />;

  return (
    <>
      <p><a href={`#${ctx.base}`}>← {ctx.p.name}</a> · <a href={`#${ctx.base}/drafts`}>All drafts</a></p>
      <h2 style={{ marginBottom: 4 }}>Posting calendar</h2>
      <p><small>Drag drafts between days, or onto "Not scheduled" to clear the date (on a phone, tap a draft and change its date). Tick a draft once it's posted. {upcoming} coming up, {unscheduled.length} not scheduled.</small></p>
      <NewDraft ideas={ctx.ideas} day={day} onDay={setDay} create={ctx.create} label="Plan a post" />
      {ctx.error && <p role="alert" style={{ color: 'crimson' }}>{ctx.error}</p>}

      <div className="bar" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <span className="bar" style={{ margin: 0 }}>
          <button onClick={() => shift(-1)} aria-label="Previous month">←</button>
          <button onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button>
          <button onClick={() => shift(1)} aria-label="Next month">→</button>
        </span>
      </div>
      <div className="wrap"><div className="cal">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => <div key={w} className="cal-head">{w}</div>)}
        {days.map(d => {
          const iso = isoOf(d);
          return (
            <div key={iso} className={`cal-day ${d.getMonth() !== month.getMonth() ? 'other' : ''} ${iso === today ? 'today' : ''} ${over === iso ? 'over' : ''}`} {...dropZone(iso)}>
              <button className="cal-num" title="Plan a post on this day" onClick={() => setDay(iso)}><span className="cal-wd">{d.toLocaleDateString(undefined, { weekday: 'short' })} </span>{d.getDate()}</button>
              {(byDay[iso] ?? []).map(chip)}
            </div>
          );
        })}
      </div></div>

      <section className={`cal-unscheduled ${over === '' ? 'over' : ''}`} {...dropZone('')}>
      <h3>Not scheduled</h3>
      {unscheduled.length === 0 ? <p><small>Every draft has a date. Drop one here to clear its date.</small></p> : (
        <ul className="notes">
          {unscheduled.map(d => (
            <li key={d.id} className="cal-row">
              {chip(d)}
              <input type="date" aria-label="Post on" style={{ width: 'auto' }} value="" onChange={e => ctx.reschedule(d, e.target.value)} />
            </li>
          ))}
        </ul>
      )}
      </section>
      {ctx.drawer}
    </>
  );
}

function Playbook({ projectId, fail }) {
  const base = '/projects/' + projectId;
  const [p, setP] = useState(null); // { name, start, done: [task ids] }
  const [tab, setTab] = useState('plan');
  const [error, setError] = useState('');
  const queue = useRef(Promise.resolve());
  const failHere = e => (e.status === 401 ? fail(e) : setError(e.message));

  useEffect(() => {
    api(base).then(x => setP({ name: x.name, start: x.playbookStart, done: lines(x.playbookDone) })).catch(failHere);
  }, []);

  if (!p) return error ? <p role="alert" style={{ color: 'crimson' }}>{error} <a href="#/">Back to projects</a></p> : <p>Loading…</p>;

  // Saves run one after another, so a slow request can't overwrite a newer change
  const save = next => {
    const prev = p;
    setP(next);
    queue.current = queue.current
      .then(() => api(base + '/playbook', { start: next.start, done: next.done.join('\n') }))
      .then(() => setError(''), e => { failHere(e); setP(prev); });
  };
  const tick = (id, on) => save({ ...p, done: on ? [...p.done, id] : p.done.filter(x => x !== id) });

  const day = dayOf(p.start);
  const phase = day && phaseOf(day);
  const nDone = p.done.filter(id => TASK_IDS.includes(id)).length;

  return (
    <>
      <p><a href={`#${base}`}>← {p.name}</a></p>
      <h2 style={{ marginBottom: 4 }}>90-day playbook</h2>
      <p><small>Build in public on social media. Every task and rule links to the reel it came from.</small></p>

      <div className="pb-counter">
        <div className="pb-day">{day ? <>Day {day}<small>/90</small></> : 'Not started'}</div>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div>{phase ? <><b>{phase.name}</b> · {phase.goal}</> : 'Set your Day 1 to begin.'}</div>
          <div className="pb-track"><div style={{ width: `${(day ?? 0) / 90 * 100}%` }} /></div>
          <small>{nDone} of {TASK_IDS.length} tasks done</small>
        </div>
        <div>
          <label htmlFor="pb-start">Day 1</label>
          <input id="pb-start" type="date" value={p.start} onChange={e => save({ ...p, start: e.target.value })} style={{ width: 'auto' }} />
          {!p.start && <button className="primary" style={{ marginLeft: 8 }} onClick={() => save({ ...p, start: todayIso() })}>Start today</button>}
        </div>
      </div>
      {error && <p role="alert" style={{ color: 'crimson' }}>Not saved: {error}</p>}

      <div className="bar" role="tablist">
        {[['plan', 'Plan'], ['rules', "Do & don't"], ['tools', 'Tools']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'primary' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'plan' && PLAN.map(ph => (
        <section key={ph.name} className={`pb-phase ${ph === phase ? 'now' : ''}`}>
          <div className="bar" style={{ justifyContent: 'space-between', margin: 0 }}>
            <h3 style={{ margin: 0 }}>{ph.name}</h3><small>Days {ph.days[0]}–{ph.days[1]}</small>
          </div>
          <p style={{ margin: '4px 0 8px' }}><small>{ph.goal}</small></p>
          {ph.weeks.map(w => (
            <div key={w.title}>
              <h4>{w.title}</h4>
              {w.tasks.map(([id, text, src]) => (
                <div key={id} className={`pb-task ${p.done.includes(id) ? 'done' : ''}`}>
                  <input type="checkbox" id={'pb-' + id} checked={p.done.includes(id)} onChange={e => tick(id, e.target.checked)} />
                  <label htmlFor={'pb-' + id}>{text}</label> <Source id={src} />
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}

      {tab === 'rules' && <Rules />}
      {tab === 'tools' && <div className="grid"><OutlierTool /><MixTool /><GutTool /></div>}
    </>
  );
}

function Rules() {
  const [f, setF] = useState('all');
  return (
    <>
      <div className="bar">
        {[['all', 'All'], ['do', 'Do'], ['dont', "Don't"]].map(([id, label]) => (
          <button key={id} aria-pressed={f === id} className={f === id ? 'primary' : ''} onClick={() => setF(id)}>{label}</button>
        ))}
      </div>
      <ul className="projects">
        {RULES.filter(r => f === 'all' || r[0] === f).map(([kind, rule, why, src]) => (
          <li key={rule} className="pb-rule">
            <span className={`pb-tag ${kind}`}>{kind === 'do' ? 'DO' : "DON'T"}</span>
            <span style={{ flex: 1 }}><b>{rule}</b><br /><small>{why}</small> <Source id={src} /></span>
          </li>
        ))}
      </ul>
    </>
  );
}

function OutlierTool() {
  const [views, setViews] = useState('48000');
  const [followers, setFollowers] = useState('6200');
  const r = outlierRatio(Number(views), Number(followers));
  return (
    <div className="pb-tool">
      <h3>Is this video an outlier?</h3>
      <p><small>Only borrow hooks and topics from videos with at least 5x more views than the creator has followers.</small></p>
      <label htmlFor="pb-views">Views</label>
      <input id="pb-views" type="number" min="0" value={views} onChange={e => setViews(e.target.value)} />
      <label htmlFor="pb-followers" style={{ marginTop: 8 }}>Creator's followers</label>
      <input id="pb-followers" type="number" min="0" value={followers} onChange={e => setFollowers(e.target.value)} />
      <p className={`pb-result ${!Number(followers) ? '' : r >= 5 ? 'good' : 'bad'}`}>
        {!Number(followers) ? "Enter the creator's follower count." : `${r.toFixed(1)}x. ${r >= 5 ? 'Outlier. Save its hook and topic.' : 'Not an outlier. Keep looking.'}`}
      </p>
      <Source id="Dey7trKBDgs" />
    </div>
  );
}

function MixTool() {
  const [n, setN] = useState(5);
  const m = mixFor(n);
  return (
    <div className="pb-tool">
      <h3>Your weekly content mix</h3>
      <label htmlFor="pb-posts">Posts per week: {n}</label>
      <input id="pb-posts" type="range" min="3" max="14" value={n} onChange={e => setN(Number(e.target.value))} />
      <p className="pb-result"><b>{m.expert}</b> expert (tips, comparisons, mistakes, Q&amp;A)<br /><b>{m.journey}</b> journey (series, numbers, your story, lessons)</p>
      <p><small>Once you have customers, make one expert post each week a real customer result.</small></p>
      <Source id="DaklGYdBPDO" />
    </div>
  );
}

function GutTool() {
  const [answers, setAnswers] = useState({});
  const complete = GUT.every((_, i) => i in answers);
  const bad = GUT.some(([, safe], i) => i in answers && answers[i] !== safe);
  return (
    <div className="pb-tool">
      <h3>Should I post this?</h3>
      {GUT.map(([q], i) => (
        <div key={q} className="pb-q">
          <span>{q}</span>
          <span className="bar" style={{ margin: 0, flexWrap: 'nowrap' }}>
            {[[true, 'Yes'], [false, 'No']].map(([v, label]) => (
              <button key={label} aria-pressed={answers[i] === v} className={answers[i] === v ? 'primary' : ''}
                onClick={() => setAnswers({ ...answers, [i]: v })}>{label}</button>
            ))}
          </span>
        </div>
      ))}
      <p className={`pb-result ${complete ? (bad ? 'bad' : 'good') : ''}`}>
        {!complete ? 'Answer all five questions.' : bad ? "Don't post it. Re-upload an older video instead." : 'Post it.'}
      </p>
      <Source id="Ddq1aA9NulM" />
    </div>
  );
}

const when = d => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const dayLabel = d => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function NotesDrawer({ base, idea, fail, onCount, onClose, initialId = null }) {
  const [notes, setNotes] = useState(null);
  const [activeId, setActiveId] = useState(initialId);
  const [error, setError] = useState('');
  const flush = useRef(null); // set by the open editor: saves pending changes
  const ideaKey = { sub: idea.sub, format: idea.format, angle: idea.angle };
  const failHere = e => (e.status === 401 ? fail(e) : setError(e.message));

  useEffect(() => { api(`${base}/notes?${new URLSearchParams(ideaKey)}`).then(setNotes).catch(failHere); }, []);
  useEffect(() => { if (notes) onCount(notes.length); }, [notes?.length]);

  // Leave the editor only after its last changes are saved; stay put if saving fails
  const leaveEditor = then => (flush.current ? flush.current() : Promise.resolve()).then(() => { flush.current = null; then(); }, () => {});
  const close = () => leaveEditor(onClose);

  const create = () => api(base + '/notes', ideaKey, 'POST').then(n => { setNotes([n, ...notes]); setActiveId(n.id); setError(''); }).catch(failHere);
  const remove = n => {
    if (!confirm('Delete this draft? This can\'t be undone.')) return;
    api(`${base}/notes/${n.id}`, {}, 'DELETE').then(() => { flush.current = null; setNotes(notes.filter(x => x.id !== n.id)); setActiveId(null); }).catch(failHere);
  };
  const save = (id, change) => api(`${base}/notes/${id}`, change).then(n => setNotes(list => list.map(x => (x.id === id ? n : x))));
  const schedule = (id, postOn) => save(id, { postOn }).then(() => setError(''), failHere);

  const active = notes?.find(n => n.id === activeId);

  return (
    <div className="overlay drawer-overlay" onClick={close}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-title" onClick={e => e.stopPropagation()}
        onKeyDown={e => e.key === 'Escape' && close()}>
        <div className="bar" style={{ justifyContent: 'space-between', marginTop: 0, alignItems: 'flex-start' }}>
          <h2 id="dr-title" style={{ margin: 0, fontSize: 17 }}>{idea.brief}</h2>
          <button onClick={close} autoFocus>Close</button>
        </div>
        {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
        {!notes ? <p>Loading…</p> : active ? (
          <>
            <div className="bar" style={{ justifyContent: 'space-between' }}>
              <button onClick={() => leaveEditor(() => setActiveId(null))}>← All drafts</button>
              <button onClick={() => remove(active)}>Delete draft</button>
            </div>
            <div className="bar" style={{ margin: 0 }}>
              <label htmlFor="post-on" style={{ margin: 0 }}>Post on</label>
              <input id="post-on" type="date" style={{ width: 'auto' }} value={active.postOn} onChange={e => schedule(active.id, e.target.value)} />
              {active.postOn && <button onClick={() => schedule(active.id, '')}>Unschedule</button>}
            </div>
            <NoteEditor key={active.id} note={active} flush={flush} save={body => save(active.id, { body })} onError={failHere} />
          </>
        ) : (
          <>
            <button className="primary" onClick={create}>+ New draft</button>
            {notes.length === 0 && <p><small>No drafts yet. Write what you want to say in this video.</small></p>}
            <ul className="notes">
              {notes.map(n => (
                <li key={n.id}>
                  <button className="note-item" onClick={() => setActiveId(n.id)}>
                    <span>{preview(n.body)}</span>
                    <small>{n.postOn ? `📅 Post ${dayLabel(n.postOn)} · ` : ''}edited {when(n.updatedAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}

function NoteEditor({ note, flush, save, onError }) {
  const [status, setStatus] = useState('');
  const timer = useRef();
  const pending = useRef(false);

  const doSave = ed => {
    clearTimeout(timer.current);
    if (!pending.current) return Promise.resolve();
    setStatus('Saving…');
    return save(JSON.stringify(ed.getJSON()))
      .then(() => { pending.current = false; setStatus('Saved'); })
      .catch(e => { setStatus('Not saved: ' + e.message); onError(e); throw e; });
  };

  const editor = useEditor({
    extensions: [StarterKit],
    content: JSON.parse(note.body),
    autofocus: 'end',
    shouldRerenderOnTransaction: true, // keeps toolbar active states in sync
    onUpdate: ({ editor: ed }) => {
      pending.current = true;
      setStatus('Unsaved changes');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => doSave(ed).catch(() => {}), 800); // autosave after you stop typing
    },
  });

  useEffect(() => {
    flush.current = () => (editor ? doSave(editor) : Promise.resolve());
    return () => clearTimeout(timer.current);
  }, [editor]);

  if (!editor) return null;
  const btn = (label, title, isActive, run) => (
    <button type="button" title={title} aria-label={title} aria-pressed={isActive} className={isActive ? 'on' : ''}
      onMouseDown={e => e.preventDefault()} onClick={run}>{label}</button>
  );
  const chain = () => editor.chain().focus();

  return (
    <div className="note-editor">
      <div className="toolbar">
        {btn('B', 'Bold', editor.isActive('bold'), () => chain().toggleBold().run())}
        {btn('I', 'Italic', editor.isActive('italic'), () => chain().toggleItalic().run())}
        {btn('S', 'Strikethrough', editor.isActive('strike'), () => chain().toggleStrike().run())}
        {btn('H2', 'Heading', editor.isActive('heading', { level: 2 }), () => chain().toggleHeading({ level: 2 }).run())}
        {btn('H3', 'Small heading', editor.isActive('heading', { level: 3 }), () => chain().toggleHeading({ level: 3 }).run())}
        {btn('• List', 'Bullet list', editor.isActive('bulletList'), () => chain().toggleBulletList().run())}
        {btn('1. List', 'Numbered list', editor.isActive('orderedList'), () => chain().toggleOrderedList().run())}
        {btn('❝', 'Quote', editor.isActive('blockquote'), () => chain().toggleBlockquote().run())}
        {btn('↶', 'Undo', false, () => chain().undo().run())}
        {btn('↷', 'Redo', false, () => chain().redo().run())}
      </div>
      <EditorContent editor={editor} className="tiptap-wrap" />
      <small>{status}</small>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Root />);
