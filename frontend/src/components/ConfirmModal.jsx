//in-page confirmation popup (replaces the browser's window.confirm)
export default function ConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p className="muted">{message}</p>
        <div className="row modal-actions">
          <button className="btn btn-ghost btn-small" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger btn-small" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
