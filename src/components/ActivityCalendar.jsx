import { useState, useMemo } from 'react';
import Calendar from 'react-calendar';
import { CURRICULUM, USERS } from '../data/curriculum';
import './ActivityCalendar.css';

function computeStreak(activeDates) {
    if (!activeDates || activeDates.length === 0) return 0;
    const sorted = [...activeDates].sort().reverse();
    const today = new Date().toISOString().split('T')[0];
    if (sorted[0] !== today) return 0;
    let streak = 1;
    for (let i = 1; i < sorted.length; i++) {
        const diff = (new Date(sorted[i - 1]) - new Date(sorted[i])) / 86400000;
        if (diff === 1) streak++;
        else break;
    }
    return streak;
}

/* Build a flat lookup: itemId → { title, sectionTitle } */
function buildItemLookup() {
    const map = {};
    CURRICULUM.forEach(section => {
        section.items.forEach(item => {
            map[item.id] = { title: item.title, duration: item.duration, sectionTitle: section.title };
        });
    });
    return map;
}

const ITEM_LOOKUP = buildItemLookup();

/* Group completedItems by date → { "2026-03-24": ["15.1", "15.2", ...] } */
function groupByDate(completedItems = {}) {
    const grouped = {};
    Object.entries(completedItems).forEach(([itemId, timestamp]) => {
        const date = timestamp.split('T')[0];
        if (!grouped[date]) grouped[date] = [];
        grouped[date].push({ itemId, timestamp });
    });
    return grouped;
}

export default function ActivityCalendar({ activeUser, userData }) {
    const [selectedDate, setSelectedDate] = useState(null);
    const [expanded, setExpanded] = useState(true);

    const byDate = useMemo(
        () => groupByDate(userData?.completedItems || {}),
        [userData?.completedItems]
    );

    if (!userData) return (
        <div className="loading-state"><div className="spinner" /><p>Loading…</p></div>
    );

    const { activeDates = [], completedItems = {} } = userData;
    const user = USERS[activeUser];
    const streak = computeStreak(activeDates);
    const totalDone = Object.keys(completedItems).length;
    const today = new Date().toISOString().split('T')[0];

    /* Calendar tile class: green = active, red = past+missed, default = future */
    const tileClassName = ({ date, view }) => {
        if (view !== 'month') return null;
        const d = date.toLocaleDateString('sv-SE');
        if (activeDates.includes(d)) return 'day-active';   // green
        if (d < today) return 'day-missed';   // red
        return null;
    };

    /* Disable future dates from being clickable */
    const tileDisabled = ({ date }) => {
        return date.toLocaleDateString('sv-SE') > today;
    };

    const handleDayClick = (date) => {
        const d = date.toLocaleDateString('sv-SE');
        if (d > today) return;
        if (selectedDate === d) {
            setExpanded(p => !p); // toggle if same day clicked
        } else {
            setSelectedDate(d);
            setExpanded(true);
        }
    };

    /* Items completed on selected date */
    const selectedItems = selectedDate ? (byDate[selectedDate] || []) : [];

    const formatDisplayDate = (dateStr) => {
        if (!dateStr) return '';
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
    };

    return (
        <div className="ac-wrap" style={{ '--uc': user.color, '--udim': user.dimColor }}>

            {/* Stats Row */}
            <div className="ac-stats">
                <div className="ac-stat-card" style={{ '--a': '#f59e0b' }}>
                    <p className="ac-stat-val">{streak} 🔥</p>
                    <p className="ac-stat-label">Current Streak</p>
                </div>
                <div className="ac-stat-card" style={{ '--a': user.color }}>
                    <p className="ac-stat-val">{activeDates.length}</p>
                    <p className="ac-stat-label">Active Days</p>
                </div>
                <div className="ac-stat-card" style={{ '--a': '#22c55e' }}>
                    <p className="ac-stat-val">{totalDone}</p>
                    <p className="ac-stat-label">Total Lectures Done</p>
                </div>
            </div>

            {/* Calendar Card */}
            <div className="ac-cal-card">
                <h3 className="ac-cal-title">
                    <span>{user.avatar}</span>
                    {user.name}'s Learning Calendar
                    <span className="ac-cal-hint">Click any past date to see details</span>
                </h3>

                <Calendar
                    tileClassName={tileClassName}
                    tileDisabled={tileDisabled}
                    onClickDay={handleDayClick}
                    calendarType="gregory"
                    showNeighboringMonth={false}
                />

                {/* Legend */}
                <div className="ac-legend">
                    <span className="legend-item">
                        <span className="legend-dot green" /> Studied
                    </span>
                    <span className="legend-item">
                        <span className="legend-dot red" /> Missed
                    </span>
                    <span className="legend-item">
                        <span className="legend-dot dim" /> Future
                    </span>
                </div>
            </div>

            {/* Day Detail Panel */}
            {selectedDate && (
                <div className="ac-detail-card">
                    <button
                        className="ac-detail-header"
                        onClick={() => setExpanded(p => !p)}
                    >
                        <div className="ac-detail-left">
                            <span className={`ac-detail-dot ${selectedItems.length > 0 ? 'green' : 'red'}`} />
                            <div>
                                <p className="ac-detail-date">{formatDisplayDate(selectedDate)}</p>
                                <p className="ac-detail-sub">
                                    {selectedItems.length > 0
                                        ? selectedItems.length + ' lecture' + (selectedItems.length > 1 ? 's' : '') + ' completed'
                                        : 'No activity on this day'}
                                </p>
                            </div>
                        </div>
                        <span className={'ac-chevron ' + (expanded ? 'open' : '')}>›</span>
                    </button>

                    {expanded && (
                        <div className="ac-detail-body">
                            {selectedItems.length === 0 ? (
                                <div className="ac-empty-day">
                                    <span>😴</span>
                                    <p>Rest day — nothing was studied.</p>
                                </div>
                            ) : (
                                <>
                                    {/* Group by section */}
                                    {(() => {
                                        const sections = {};
                                        selectedItems.forEach(({ itemId, timestamp }) => {
                                            const info = ITEM_LOOKUP[itemId];
                                            if (!info) return;
                                            const sec = info.sectionTitle;
                                            if (!sections[sec]) sections[sec] = [];
                                            sections[sec].push({ itemId, timestamp, ...info });
                                        });
                                        return Object.entries(sections).map(([secTitle, items]) => (
                                            <div key={secTitle} className="ac-detail-section">
                                                <p className="ac-detail-sec-name">📂 {secTitle}</p>
                                                {items.map(({ itemId, title, duration, timestamp }) => (
                                                    <div key={itemId} className="ac-detail-item">
                                                        <span className="ac-item-check">✅</span>
                                                        <div className="ac-item-info">
                                                            <span className="ac-item-id">{itemId}</span>
                                                            <span className="ac-item-title">{title}</span>
                                                        </div>
                                                        <div className="ac-item-meta">
                                                            <span className="ac-item-dur">⏱ {duration}</span>
                                                            <span className="ac-item-time">
                                                                {new Date(timestamp).toLocaleTimeString('en-IN', {
                                                                    hour: '2-digit', minute: '2-digit'
                                                                })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ));
                                    })()}

                                    {/* Day Summary */}
                                    <div className="ac-day-summary">
                                        <span>🎯 Total: <strong>{selectedItems.length} lecture{selectedItems.length > 1 ? 's' : ''}</strong> completed on this day</span>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}
