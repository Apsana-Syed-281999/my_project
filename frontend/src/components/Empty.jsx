export default function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && <span className="empty-icon"><Icon size={24} /></span>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
