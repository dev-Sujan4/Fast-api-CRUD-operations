import { ArrowDownWideNarrow, BookOpen, ChevronDown, ChevronLeft, ChevronRight, ListFilter, Pencil, Search, Trash2, UsersRound, X } from 'lucide-react';

const pageSize = 5;
const avatarColors = ['violet', 'teal', 'peach', 'blue', 'rose'];

const sortingOptions = [
  { value: 'name', label: 'Name A–Z', compare: (a, b) => a.name.localeCompare(b.name) },
  { value: 'newest', label: 'Newest first', compare: (a, b) => b.id - a.id },
  { value: 'highest', label: 'Highest marks', compare: (a, b) => b.marks - a.marks },
  { value: 'lowest', label: 'Lowest marks', compare: (a, b) => a.marks - b.marks },
  { value: 'youngest', label: 'Youngest first', compare: (a, b) => a.age - b.age },
  { value: 'oldest', label: 'Oldest first', compare: (a, b) => b.age - a.age },
];

function StudentRow({ student, openDialog }) {
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  const color = avatarColors[Math.abs(student.id) % avatarColors.length];

  return (
    <tr>
      <td>
        <div className="student-cell">
          <span className={`avatar ${color}`} aria-hidden="true">{initials}</span>
          <div className="student-identity">
            <button className="student-name" onClick={() => openDialog('details', student)}>{student.name}</button>
            <span className="student-email" title={student.email}>{student.email}</span>
          </div>
        </div>
      </td>
      <td className="student-id">#{student.id}</td>
      <td><span className="course-tag">{student.course}</span></td>
      <td className="numeric">{student.age}</td>
      <td className="numeric marks">{student.marks}</td>
      <td>
        <div className="row-actions">
          <button className="icon-button" title="Edit student" aria-label={`Edit ${student.name}`} onClick={() => openDialog('edit', student)}><Pencil size={16} /></button>
          <button className="icon-button delete-trigger" title="Delete student" aria-label={`Delete ${student.name}`} onClick={() => openDialog('delete', student)}><Trash2 size={16} /></button>
        </div>
      </td>
    </tr>
  );
}

export default function StudentDirectory({ students, courses, loading, loadError, filters, setFilters, openDialog }) {
  const { search, course, sort, page } = filters;
  const term = search.trim().toLowerCase();
  const compare = sortingOptions.find((option) => option.value === sort).compare;
  const filtered = students.filter((student) => {
    const matchesCourse = !course || student.course.toLowerCase() === course;
    const matchesSearch = [student.name.toLowerCase(), student.email.toLowerCase(), `#${student.id}`]
      .some((value) => value.includes(term));
    return matchesCourse && matchesSearch;
  }).sort((a, b) => compare(a, b) || a.id - b.id);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * pageSize;
  const visibleStudents = filtered.slice(start, start + pageSize);
  const changeFilter = (name, value) => setFilters((previous) => ({ ...previous, [name]: value, page: 1 }));
  const changePage = (nextPage) => setFilters((previous) => ({ ...previous, page: nextPage }));
  const clearFilters = () => setFilters((previous) => ({ ...previous, search: '', course: '', page: 1 }));

  return (
    <section className="directory panel" aria-labelledby="directory-heading">
      <div className="panel-heading">
        <h2 id="directory-heading">All students</h2>
        {!loadError && !loading && <span className="count-tag">{students.length}</span>}
      </div>
      <div className="directory-toolbar">
        <div className="search-field">
          <Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search students" placeholder="Search name, email, or ID…" value={search} onChange={(event) => changeFilter('search', event.target.value)} />
          {search && <button className="icon-button" aria-label="Clear search" onClick={() => changeFilter('search', '')}><X size={17} /></button>}
        </div>
        <div className="filter-controls">
          <div className="select-field">
            <ListFilter size={16} aria-hidden="true" />
            <select aria-label="Filter by course" value={course} onChange={(event) => changeFilter('course', event.target.value)}>
              <option value="">All courses</option>
              {courses.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </div>
          <div className="select-field">
            <ArrowDownWideNarrow size={16} aria-hidden="true" />
            <select aria-label="Sort students" value={sort} onChange={(event) => changeFilter('sort', event.target.value)}>
              {sortingOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </div>
        </div>
      </div>

      {loading && students.length === 0 ? (
        <div className="empty-state" role="status">Loading students…</div>
      ) : visibleStudents.length === 0 ? (
        <div className="empty-state">
          <span className="stat-icon violet">{course ? <BookOpen size={21} /> : <UsersRound size={21} />}</span>
          <strong>{loadError ? 'Student records unavailable' : students.length ? 'No matching students' : 'No students yet'}</strong>
          {!loadError && (search || course) && <button className="button secondary" onClick={clearFilters}>Clear filters</button>}
          {!loadError && !students.length && !search && !course && <button className="button secondary" onClick={() => openDialog('create')}>Add your first student</button>}
        </div>
      ) : (
        <>
          <div className="table-scroll" role="region" aria-label="Student records" tabIndex={0}>
            <table>
              <thead><tr><th scope="col">Student</th><th scope="col">ID</th><th scope="col">Course</th><th scope="col">Age</th><th scope="col">Marks</th><th scope="col" className="actions-heading">Actions</th></tr></thead>
              <tbody>{visibleStudents.map((student) => <StudentRow key={student.id} student={student} openDialog={openDialog} />)}</tbody>
            </table>
          </div>
          <div className="table-footer">
            <span aria-live="polite">Showing <strong>{start + 1}–{start + visibleStudents.length}</strong> of <strong>{filtered.length}</strong></span>
            <nav className="pagination" aria-label="Student list pages">
              <button className="icon-button page-button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}><ChevronLeft size={17} /></button>
              <span>{currentPage} / {pages}</span>
              <button className="icon-button page-button" aria-label="Next page" disabled={currentPage === pages} onClick={() => changePage(currentPage + 1)}><ChevronRight size={17} /></button>
            </nav>
          </div>
        </>
      )}
    </section>
  );
}
