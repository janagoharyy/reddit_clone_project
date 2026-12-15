export default function Pagination({ page, setPage, hasMore }) {
  return (
    <div className="pagination">
      <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
      <span className="muted">Page {page}</span>
      <button className="btn btn-ghost" disabled={!hasMore} onClick={() => setPage(page + 1)}>Next →</button>
    </div>
  );
}
