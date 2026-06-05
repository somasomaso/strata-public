export default function Badge({ children, variant = 'default', className = '' }) {
  // variants: blue, green, orange, red, default
  const baseClass = 'badge';
  const variantClass = `badge-${variant}`;
  
  return (
    <span className={`${baseClass} ${variantClass} ${className}`.trim()}>
      {children}
    </span>
  );
}
