import Calendar from 'react-calendar';
import { USERS } from '../data/curriculum';
import './ActivityCalendar.css';

/* Streak calculation helper */
function computeStreak(activeDates) {
    if (!activeDates || activeDates.length === 0) return 0;
    const sorted = [...activeDates].sort().reverse();
    const today = new Date().toISOString().split('T')[0];
    if (sorted[0] !== today) return 0;
    let streak = 1;
    for (let i = 1; i < sorted.length; i++) {
        const prev = new Date(sorted[i - 1]);
        const curr = new Date(sorted[i]);
        const diff = (prev - curr) / (1000 * 60 * 60 * 24);
        if (diff === 1) streak++;
        else break;
    }
    return streak;
}

export default function ActivityCalendar({ activeUser, userData }) {
    if (!userData) return <div className="loading-state"><div className="spinner" /><p>Loading…</p></div>;

    const { activeDates = [], completedItems = {} } = userData;
    const user = USERS[activeUser];
    const streak = computeStreak(activeDates);
    const totalDays = activeDates.length;
    const totalDone = Object.keys(completedItems).length;

    const tileClassName = ({ date }) => {
        const dateStr = date.toLocaleDateString('sv-SE'); // YYYY-MM-DD
        return activeDates.includes(dateStr) ? 'active-day' : null;
    };

    return (
        <div className="ac-wrap" style={{ '--uc': user.color, '--udim': user.dimColor }}>
            {/* Stats Row */}
            <div className="ac-stats">
                {[
                    { label: 'Current Streak', value: `${streak} 🔥`, accent: '#f59e0b' },
                    { label: 'Active Days', value: totalDays, accent: user.color },
                    { label: 'Total Lectures', value: totalDone, accent: var_or(user.color, '#3b82f6') },
                ].map(s => (
                    <div key={s.label} className="ac-stat-card" style={{ '--a': s.accent }}>
                        <p className="ac-stat-val">{s.value}</p>
                        <p className="ac-stat-label">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Calendar */}
            <div className="ac-cal-card">
                <h3 className="ac-cal-title">
                    <span>{user.avatar}</span> {user.name}'s Learning Calendar
                </h3>
                <Calendar
                    tileClassName={tileClassName}
                    calendarType="gregory"
                    showNeighboringMonth={false}
                />
                <div className="ac-legend">
                    <span className="legend-dot" style={{ background: user.color }} />
                    <span>Active learning day</span>
                </div>
            </div>
        </div>
    );
}

// Small helper to avoid CSS var issues in inline JSX style
function var_or(val) { return val; }
