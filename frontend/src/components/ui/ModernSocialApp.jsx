import React, { useState } from 'react';
import LeftSidebar from './LeftSidebar';
import HomeFeed from './HomeFeed';
import ExploreView from './ExploreView';
import MessagesView from './MessagesView';
import SearchPage from './SearchPage';
import ProfilePage from './ProfilePage';
import './design-system.css';

/**
 * ModernSocialApp - Complete social networking UI shell
 * 
 * Features:
 * - Fixed left sidebar navigation (Home, Explore, Search, Messages, Profile)
 * - Dynamic content area with smooth transitions
 * - Responsive grid layout
 * - Instagram-inspired but professional design
 * - Glassmorphism, gradients, smooth shadows
 * 
 * Usage:
 * <ModernSocialApp user={{ firstname: 'Abhishek', lastname: 'Reddy' }} />
 */
export default function ModernSocialApp({ user = {} }){
  const [active, setActive] = useState('home');
  const [selectedUser, setSelectedUser] = useState(null);

  // Mock data
  const mockPosts = [
    { id:1, authorName:'Abhishek Reddy', authorInitials:'AR', timestamp:'2h ago', subtitle:'Shipping fast 🚀', body:'Just launched v2 of our SaaS platform. 150+ features shipped!', likes:234, comments:45 },
    { id:2, authorName:'Sarah Chen', authorInitials:'SC', timestamp:'4h ago', subtitle:'Founder @ TechX', body:'AI agents are the future. Here\'s why...', likes:567, comments:89 },
  ];

  const mockConversations = [
    { id:1, avatar:'AR', name:'Abhishek Reddy', lastMsg:'That sounds great!', messages:[{text:'Hey, how\'s it going?', sent:false}, {text:'Great! Working on new features', sent:true}, {text:'That sounds great!', sent:false}] },
    { id:2, avatar:'SC', name:'Sarah Chen', lastMsg:'See you tomorrow', messages:[{text:'Want to grab coffee?', sent:false}, {text:'Sure!', sent:true}] },
  ];

  const mockExploreItems = [
    { id:1, username:'@buildfast', caption:'Just hit $1M ARR 🎉 #startup #saaS', video:'', image:'https://via.placeholder.com/400x600?text=SaaS+Success' },
    { id:2, username:'@devlife', caption:'New design system published #ui #design', video:'', image:'https://via.placeholder.com/400x600?text=Design+System' },
  ];

  const renderContent = ()=> {
    if(selectedUser && active !== 'home') {
      return <ProfilePage user={selectedUser} isOwnProfile={false} onFollow={()=>alert('Followed!')} onMessage={()=>{setActive('messages');setSelectedUser(null)}} />;
    }

    switch(active) {
      case 'home': return <HomeFeed posts={mockPosts} onLike={(p)=>alert(`Liked ${p.authorName}'s post`)} onComment={(p)=>alert(`Commenting on ${p.authorName}'s post`)} />;
      case 'explore': return <ExploreView items={mockExploreItems} />;
      case 'search': return <SearchPage onSearch={()=>{}} onSelectUser={(u)=>{setSelectedUser(u);setActive('profile')}} />;
      case 'messages': return <MessagesView conversations={mockConversations} onSelectConv={()=>{}} />;
      case 'profile': return <ProfilePage user={user} isOwnProfile={true} onEditProfile={()=>alert('Edit profile modal')} onFollow={()=>{}} onMessage={()=>{}} />;
      default: return <HomeFeed posts={mockPosts} />;
    }
  };

  return (
    <div className="app-shell">
      <LeftSidebar active={active} onNavigate={setActive} user={user} />
      {renderContent()}
    </div>
  );
}
