import { useEffect, useRef } from 'react';
import { GraduationCap, Pencil, Trash2, UserRoundPlus, X } from 'lucide-react';

export function Modal({ title, icon: Icon, close, busy = false, danger = false, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}
    >
      <div className="modal-heading">
        <span className={`stat-icon ${danger ? 'rose' : 'violet'}`}><Icon size={22} /></span>
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button modal-close" onClick={close} disabled={busy} aria-label="Close dialog"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}

const fields = [
  { name: 'name', label: 'Full name', type: 'text', placeholder: 'e.g. Aisha Sharma', wide: true },
  { name: 'email', label: 'Email address', type: 'email', placeholder: 'e.g. aisha@example.com', wide: true },
  { name: 'course', label: 'Course', type: 'text', placeholder: 'e.g. Python', wide: true },
  { name: 'age', label: 'Age', type: 'number', placeholder: 'e.g. 21' },
  { name: 'marks', label: 'Marks', type: 'number', placeholder: 'e.g. 85' },
];

export function StudentForm({ record, courses, save, close, busy, error }) {
  function submit(event) {
    event.preventDefault();
    const inputs = new FormData(event.currentTarget);
    const values = {};
    for (const field of fields) {
      const raw = inputs.get(field.name).trim();
      const value = field.type === 'number' ? Number(raw) : raw;
      if (!record || value !== record[field.name]) values[field.name] = value;
    }
    save(values);
  }

  return (
    <Modal title={record ? 'Edit student' : 'Add student'} icon={record ? Pencil : UserRoundPlus} close={close} busy={busy}>
      <form onSubmit={submit} className="student-form">
        <div className="form-grid">
          {fields.map((field) => (
            <label key={field.name} className={field.wide ? 'wide' : undefined}>
              {field.label}
              <input
                name={field.name}
                type={field.type}
                placeholder={field.placeholder}
                defaultValue={record?.[field.name] ?? ''}
                min={field.type === 'number' ? 1 : undefined}
                max={field.type === 'number' ? 2147483647 : undefined}
                step={field.type === 'number' ? 1 : undefined}
                list={field.name === 'course' ? 'course-suggestions' : undefined}
                pattern={field.name === 'name' || field.name === 'course' ? '.*\\S.*' : undefined}
                disabled={busy}
                autoFocus={field.name === 'name'}
                required
              />
            </label>
          ))}
          <datalist id="course-suggestions">{courses.map((course) => <option key={course} value={course} />)}</datalist>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={close} disabled={busy}>Cancel</button>
          <button className="button primary" disabled={busy}>{busy ? 'Saving…' : record ? 'Save changes' : 'Add student'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function StudentDetails({ record, edit, close }) {
  return (
    <Modal title={record.name} icon={GraduationCap} close={close}>
      <dl className="details-grid">
        <div><dt>Student ID</dt><dd>#{record.id}</dd></div>
        <div><dt>Course</dt><dd>{record.course}</dd></div>
        <div className="wide"><dt>Email address</dt><dd>{record.email}</dd></div>
        <div><dt>Age</dt><dd>{record.age}</dd></div>
        <div><dt>Marks</dt><dd>{record.marks}</dd></div>
      </dl>
      <div className="modal-footer">
        <button className="button secondary" onClick={close}>Close</button>
        <button className="button primary" onClick={edit}><Pencil size={16} /> Edit student</button>
      </div>
    </Modal>
  );
}

export function DeleteStudent({ record, remove, close, busy, error }) {
  return (
    <Modal title="Delete student?" icon={Trash2} danger close={close} busy={busy}>
      <p className="modal-copy"><strong>{record.name}</strong> (#{record.id}) will be removed from the directory.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-footer">
        <button className="button secondary" onClick={close} disabled={busy} autoFocus>Cancel</button>
        <button className="button danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete student'}</button>
      </div>
    </Modal>
  );
}
