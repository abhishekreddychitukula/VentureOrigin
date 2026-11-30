import React from 'react';
import '../../components/dashboard/social-dashboard.css';
import './design-system.css';

export default function LeftSidebar({ active, onNavigate, user }){
  const items = [
    { key: 'home', label: 'Home', icon: '⌂' },
    { key: 'explore', label: 'Explore', icon: '▣' },
    { key: 'search', label: 'Search', icon: '⌕' },
    { key: 'messages', label: 'Messages', icon: '✉' },
    { key: 'notifications', label: 'Notifications', icon: '🔔' },
    { key: 'profile', label: 'Profile', icon: '◔' },
  ];

  return (
    <aside className="left-nav">
      <div className="logo">IG</div>
      <nav>
        {items.map((it)=> (
          <div key={it.key} className={`nav-item ${active===it.key? 'active' : ''}`} onClick={()=>onNavigate(it.key)}>
            <div style={{width:28, textAlign:'center'}}>{it.icon}</div>
            <div style={{fontSize:13}}>{it.label}</div>
          </div>
        ))}
      </nav>

      <div className="avatar" onClick={()=>onNavigate('profile')} title="Open profile">
        {user?.firstname ? user.firstname[0].toUpperCase() : 'U'}
      </div>
    </aside>
  );
}
