import { USERS } from '../data/curriculum';
import './ProfileSwitcher.css';

export default function ProfileSwitcher({ activeUser, setActiveUser }) {
    return (
        <div className="profile-switcher">
            {Object.values(USERS).map(user => (
                <button
                    key={user.id}
                    className={`profile-btn ${activeUser === user.id ? 'active' : ''}`}
                    style={{ '--ucolor': user.color, '--udim': user.dimColor }}
                    onClick={() => setActiveUser(user.id)}
                >
                    <span className="p-avatar">{user.avatar}</span>
                    <span className="p-name">{user.name}</span>
                </button>
            ))}
        </div>
    );
}
