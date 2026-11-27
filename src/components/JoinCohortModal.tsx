import { Mail, User, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StudyCohort } from '../types/cohort';

interface JoinCohortModalProps {
  cohort: StudyCohort | null;
  defaultName: string;
  defaultEmail: string;
  onClose: () => void;
  onConfirmJoin: (cohortId: string, name: string, email: string, role: string) => void;
}

export function JoinCohortModal({
  cohort,
  defaultName,
  defaultEmail,
  onClose,
  onConfirmJoin,
}: JoinCohortModalProps) {
  const [name, setName] = useState(defaultName === 'You' ? '' : defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [role, setRole] = useState('Cohort Learner');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!cohort) return;
    setName(defaultName === 'You' ? '' : defaultName);
    setEmail(defaultEmail);
    setError('');
  }, [cohort, defaultName, defaultEmail]);

  useEffect(() => {
    if (!cohort) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cohort, onClose]);

  if (!cohort) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'You';
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address so cohort Google Meet links can be sent to you.');
      return;
    }

    onConfirmJoin(cohort.id, cleanName, cleanEmail, role.trim() || 'Cohort Learner');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-cohort-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {cohort.coursePlatform} · {cohort.weeklyHours} hrs/wk
            </p>
            <h2 id="join-cohort-title" className="font-display text-lg font-bold text-slate-900 mt-0.5">
              Join {cohort.courseName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Provide your email address so cohort organizers can send you Google Meet links and
            calendar reminders for fixed study discussions.
          </p>

          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="join-name" className="block text-sm font-medium text-slate-800 mb-1.5">
              Your Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="join-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tehzeeb Fatima"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="join-email" className="block text-sm font-medium text-slate-800 mb-1.5">
              Email Address (for Google Meet invites)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="join-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="join-role" className="block text-sm font-medium text-slate-800 mb-1.5">
              Background or Focus (optional)
            </label>
            <input
              id="join-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. CS Student, Product Designer"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Join Cohort &amp; Save Email
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
