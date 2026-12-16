export default function Card({ as: Tag = 'div', className = '', children, ...props }) {
  return <Tag className={`card-base ${className}`} {...props}>{children}</Tag>
}
