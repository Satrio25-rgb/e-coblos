import Logo from './Logo';

export default function BrandLogo({ className = 'h-12 w-auto', ...props }) {
    return <Logo className={className} {...props} />;
}
