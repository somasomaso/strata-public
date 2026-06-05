export default function Button({ 
  children, 
  variant = 'primary', // primary | outline | ghost | danger
  size = 'md', // sm | md | lg
  fullWidth = false,
  className = '',
  ...props 
}) {
  const baseClass = 'btn';
  const variantClass = variant === 'primary' ? 'btn-primary' : variant === 'outline' ? 'btn-outline' : variant === 'danger' ? 'btn-danger' : 'btn-ghost';
  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  const fullClass = fullWidth ? 'btn-full' : '';
  
  return (
    <button 
      className={`${baseClass} ${variantClass} ${sizeClass} ${fullClass} ${className}`.trim()} 
      {...props}
    >
      {children}
    </button>
  );
}
