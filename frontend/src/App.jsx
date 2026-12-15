import { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, CheckCircle2, ChevronRight, CircleAlert, ExternalLink, GraduationCap, Plus, RefreshCw, UsersRound, X } from 'lucide-react';
import { apiDocsUrl, studentApi } from './api.js';
import StudentDirectory from './StudentDirectory.jsx';
import { DeleteStudent, StudentDetails, StudentForm } from './StudentDialogs.jsx';

const formatMarks = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function Stat({ icon: Icon, color, label, value }) {
  return (
    <div className="stat panel">
      <span className={`stat-icon ${color}`} aria-hidden="true"><Icon size={21} /></span>
      <div className="stat-copy"><span>{label}</span><strong>{value}</strong></div>
    </div>
  );
}

function CourseDirectory({ courses, openCourse, loading, error }) {
  if (loading || !courses.length) {
    return (
      <div className="panel empty-state" role="status">
        <span className="stat-icon violet"><BookOpen size={21} /></span>
        <strong>{loading ? 'Loading courses…' : error ? 'Courses unavailable' : 'No courses yet'}</strong>
      </div>
    );
  }

  return (
    <section className="course-grid" aria-label="Courses">
      {courses.map((course) => (
        <article className="course-card panel" key={course.key}>
          <span className="stat-icon violet"><BookOpen size={21} /></span>
          <h2>{course.name}</h2>
          <p>{course.count} {course.count === 1 ? 'student' : 'students'} <span>·</span> {formatMarks.format(course.marks / course.count)} avg. marks</p>
          <button className="text-button" onClick={() => openCourse(course.key)}>View students <ArrowRight size={17} /></button>
        </article>
      ))}
    </section>
  );
}

export default function App() {
  const [studentList, setStudentList] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [view, setView] = useState('students');
  const [filters, setFilters] = useState({ search: '', course: '', sort: 'age:asc', page: 1 });
  const [dialog, setDialog] = useState(null);
  const [dialogError, setDialogError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const { sort } = filters;
  const students = studentList?.students ?? [];
  const loading = studentList?.sort !== sort || studentList?.refreshVersion !== refreshVersion;
  const loadError = loading ? '' : studentList.error;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadStudents() {
      try {
        const records = await studentApi.list(sort, signal);
        if (!signal.aborted) {
          setStudentList({ sort, refreshVersion, students: records, error: '' });
        }
      } catch (error) {
        if (!signal.aborted) {
          setStudentList({ sort, refreshVersion, students: [], error: error.message });
        }
      }
    }

    loadStudents();
    return () => controller.abort();
  }, [sort, refreshVersion]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const courseMap = new Map();
  let totalMarks = 0;
  for (const student of students) {
    const key = student.course.toLowerCase();
    if (!courseMap.has(key)) courseMap.set(key, { key, name: student.course, count: 0, marks: 0 });
    const course = courseMap.get(key);
    course.count += 1;
    course.marks += student.marks;
    totalMarks += student.marks;
  }
  const courses = Array.from(courseMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  const hasData = students.length > 0 || (!loading && !loadError);
  const showingStudents = view === 'students';

  function refresh() {
    setRefreshVersion((previous) => previous + 1);
  }

  function showCourse(course) {
    setFilters((previous) => ({ ...previous, course, search: '', page: 1 }));
    setView('students');
  }

  function openDialog(type, record) {
    setDialogError('');
    setDialog({ type, record });
  }

  async function saveStudent(values) {
    if (busy) return;
    const record = dialog.record;

    setBusy(true);
    setDialogError('');
    try {
      if (record) {
        await studentApi.update(record.id, values);
      } else {
        await studentApi.create(values);
        setFilters((previous) => ({ ...previous, search: '', course: '', page: 1 }));
        setView('students');
      }
      refresh();
      setDialog(null);
      setNotice(record ? 'Student updated' : 'Student added');
    } catch (error) {
      setDialogError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeStudent() {
    if (busy) return;
    setBusy(true);
    setDialogError('');
    try {
      await studentApi.remove(dialog.record.id);
      refresh();
      setDialog(null);
      setNotice('Student deleted');
    } catch (error) {
      setDialogError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><GraduationCap size={24} /></span><span>Rollcall</span></div>
        <nav className="sidebar-nav" aria-label="Workspace">
          <span className="nav-label">Workspace</span>
          <button className="nav-item" aria-current={showingStudents ? 'page' : undefined} onClick={() => setView('students')}><UsersRound size={19} /><span>Students</span></button>
          <button className="nav-item" aria-current={!showingStudents ? 'page' : undefined} onClick={() => setView('courses')}><BookOpen size={19} /><span>Courses</span></button>
        </nav>
        <div className="sidebar-footer">
          <a className="nav-item" href={apiDocsUrl} target="_blank" rel="noreferrer" title="API documentation"><ExternalLink size={18} /><span>API documentation</span></a>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{showingStudents ? 'Students' : 'Courses'}</strong></div>
          <div className="connection-tools">
            <span className={`connection-status ${loadError ? 'disconnected' : loading ? 'connecting' : ''}`} role="status">
              <span className="connection-dot" />{loading ? 'Connecting' : loadError ? 'API unavailable' : 'API connected'}
            </span>
            <button className="icon-button refresh-button" aria-label="Refresh students" title="Refresh students" disabled={loading || busy} onClick={() => refresh()}><RefreshCw size={17} className={loading ? 'spinning' : undefined} /></button>
          </div>
        </header>

        <main className="workspace-content">
          <section className="hero" aria-labelledby="page-title">
            <img src={`${import.meta.env.BASE_URL}student-banner.jpg`} alt="" className="hero-image" />
            <div className="hero-copy">
              <h1 id="page-title">{showingStudents ? 'Student directory' : 'Courses'}</h1>
              {showingStudents ? (
                <><p>Manage student records, courses, and marks.</p><button className="button primary" onClick={() => openDialog('create')} disabled={loading || !!loadError}><Plus size={19} /> Add student</button></>
              ) : <p>Browse courses and see who’s enrolled.</p>}
            </div>
          </section>

          <section className="stats" aria-label="Student overview">
            <Stat icon={UsersRound} label="Total students" value={hasData ? students.length : '—'} color="violet" />
            <Stat icon={BookOpen} label="Courses" value={hasData ? courses.length : '—'} color="blue" />
            <Stat icon={BarChart3} label="Average marks" value={students.length ? formatMarks.format(totalMarks / students.length) : '—'} color="teal" />
          </section>

          {loadError && <div className="load-error" role="alert"><CircleAlert size={20} /><p>{loadError}</p><button className="button secondary" onClick={() => refresh()}>Retry</button></div>}

          {showingStudents ? (
            <StudentDirectory {...{ students, courses, loading, loadError, filters, setFilters, openDialog }} />
          ) : <CourseDirectory courses={courses} openCourse={showCourse} loading={loading} error={loadError} />}
        </main>
      </div>

      {dialog?.type === 'details' && <StudentDetails record={dialog.record} edit={() => openDialog('edit', dialog.record)} close={() => setDialog(null)} />}
      {(dialog?.type === 'create' || dialog?.type === 'edit') && <StudentForm record={dialog.record} courses={courses.map((course) => course.name)} save={saveStudent} close={() => setDialog(null)} busy={busy} error={dialogError} />}
      {dialog?.type === 'delete' && <DeleteStudent record={dialog.record} remove={removeStudent} close={() => setDialog(null)} busy={busy} error={dialogError} />}
      {notice && <div className="notice" role="status"><CheckCircle2 size={20} /><span>{notice}</span><button className="icon-button" onClick={() => setNotice('')} aria-label="Dismiss message"><X size={17} /></button></div>}
    </div>
  );
}
