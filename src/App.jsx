import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { USERS } from './data/curriculum';
import ProfileSwitcher from './components/ProfileSwitcher';
import CurriculumTracker from './components/CurriculumTracker';
import ActivityCalendar from './components/ActivityCalendar';
import ComparisonDashboard from './components/ComparisonDashboard';
import './App.css';

const TABS = [
    { id: 'tracker', label: '📚 Curriculum' },
    { id: 'calendar', label: '📅 Activity' },
    { id: 'dashboard', label: '📊 Dashboard' },
];

export default function App() {
    const [activeUser, setActiveUser] = useState('userA');
    const [userData, setUserData] = useState({ userA: null, userB: null });
    const [activeTab, setActiveTab] = useState('tracker');

    /* Initialize user docs once */
    const initUser = async (uid) => {
        const ref = doc(db, 'users', uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
            await setDoc(ref, {
                name: USERS[uid].name,
                completedItems: {},
                activeDates: [],
            });
        }
    };

    useEffect(() => {
        initUser('userA');
        initUser('userB');

        /* Real-time listeners for both users */
        const unsubA = onSnapshot(doc(db, 'users', 'userA'), (snap) => {
            if (snap.exists()) setUserData(prev => ({ ...prev, userA: snap.data() }));
        });
        const unsubB = onSnapshot(doc(db, 'users', 'userB'), (snap) => {
            if (snap.exists()) setUserData(prev => ({ ...prev, userB: snap.data() }));
        });

        return () => { unsubA(); unsubB(); };
    }, []);

    return (
        <div className="app">
            <header className="app-header">
                <div className="header-brand">
                    <span className="brand-icon">🧠</span>
                    <div>
                        <h1 className="brand-title">ML Track</h1>
                        <p className="brand-sub">ML/DL Course Progress Tracker</p>
                    </div>
                </div>
                <ProfileSwitcher activeUser={activeUser} setActiveUser={setActiveUser} />
            </header>

            <nav className="app-nav">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            <main className="app-main">
                {activeTab === 'tracker' && <CurriculumTracker activeUser={activeUser} userData={userData[activeUser]} />}
                {activeTab === 'calendar' && <ActivityCalendar activeUser={activeUser} userData={userData[activeUser]} />}
                {activeTab === 'dashboard' && <ComparisonDashboard userData={userData} />}
            </main>
        </div>
    );
}
