import './home.css';
import logo from '../assets/website_logo.jpg';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Moon, Sun, UserRound, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ToolbarProps {
    onLogin: () => void;
    dark?: boolean;
    onToggleTheme?: () => void;
    showDashboard?: boolean;
}

export default function Toolbar({ onLogin, dark = false, onToggleTheme, showDashboard = false }: ToolbarProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user, isAuthenticated, isInitializing, signOut } = useAuth();
    const links = [['Home', '/'], ...(showDashboard || isAuthenticated ? [['Dashboard', '/dashboard']] : []), ['Features', '/features'], ['How it works', '/#how-it-works'], ['Pricing', '/pricing'], ['FAQ', '/faq']];
    const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U';

    useEffect(() => {
        if (!profileOpen) return;
        const closeOnOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) setProfileOpen(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setProfileOpen(false);
        };
        document.addEventListener('pointerdown', closeOnOutside);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOnOutside);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [profileOpen]);

    const openDestination = (path: string) => {
        setProfileOpen(false);
        setMenuOpen(false);
        navigate(path);
    };

    const handleSignOut = () => {
        setProfileOpen(false);
        void signOut().catch(() => undefined).finally(() => navigate('/'));
    };

    return <div className="site-nav-wrap"><nav className="site-nav">
        <Link className="brand-lockup" to="/" aria-label="BGRemove AI home"><img src={logo} alt=""/><span>BGRemove<span className="brand-ai"> AI</span></span></Link>
        <div className="nav-links">{links.map(([name, href]) => <Link key={name} to={href}>{name}</Link>)}</div>
        <div className="nav-actions">
            {isInitializing ? null : isAuthenticated && user ? (
                <div className="profile-menu-anchor" ref={profileMenuRef}>
                    <button className="toolbar-profile-button" aria-label="Open profile menu" aria-haspopup="menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
                        <span className="toolbar-avatar">{initials}</span>
                        <ChevronDown size={15} className={profileOpen ? 'profile-chevron profile-chevron-open' : 'profile-chevron'} />
                    </button>
                    {profileOpen && <div className="toolbar-profile-popover" role="menu">
                        <div className="toolbar-profile-summary"><span className="toolbar-avatar toolbar-avatar-large">{initials}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div>
                        <div className="toolbar-profile-divider" />
                        <button role="menuitem" onClick={() => openDestination('/dashboard/profile')}><UserRound size={16}/>Profile</button>
                        <button role="menuitem" onClick={() => openDestination('/dashboard')}><LayoutDashboard size={16}/>Dashboard</button>
                        <div className="toolbar-profile-divider" />
                        <button role="menuitem" className="toolbar-profile-signout" onClick={handleSignOut}><LogOut size={16}/>Back to guest mode</button>
                    </div>}
                </div>
            ) : <button className="nav-login" onClick={onLogin}>Log in</button>}
            <button className="theme-toggle" aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`} onClick={onToggleTheme}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
            {!isAuthenticated && !isInitializing && <a className="nav-cta" href="#upload">Get started <span>→</span></a>}
        </div>
        <button className="mobile-nav-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
        {menuOpen && <div className="mobile-nav-panel">{links.map(([name, href]) => <Link key={name} to={href} onClick={() => setMenuOpen(false)}>{name}</Link>)}{isAuthenticated && <button onClick={() => openDestination('/dashboard/profile')}><UserRound size={17}/> Profile</button>}<button onClick={onToggleTheme}>{dark ? <Sun size={17}/> : <Moon size={17}/>} Switch theme</button>{!isAuthenticated && !isInitializing && <button className="mobile-get-started" onClick={() => { setMenuOpen(false); document.querySelector('#upload')?.scrollIntoView({ behavior: 'smooth' }); }}>Get started</button>}</div>}
    </nav></div>;
}
