import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { PublicUser } from '../types.ts';

interface ProfilePageProps {
  user: PublicUser;
  totalCorrections: number;
  onUserUpdated: (user: PublicUser) => void;
  onLogout: () => void;
  onAccountDeleted: () => void;
}

export function ProfilePage({
  user,
  totalCorrections,
  onUserUpdated,
  onLogout,
  onAccountDeleted,
}: ProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError('Name must be at least 2 characters long.');
      return;
    }
    setSavingName(true);
    try {
      const res = await api.updateProfile(trimmed);
      onUserUpdated(res.user);
      setNameSuccess('Profile name updated.');
    } catch (err) {
      setNameError(
        err instanceof Error ? err.message : 'Unable to update your profile.'
      );
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword) {
      setPasswordError('Please fill in both your current and new password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordSuccess(res.message || 'Password updated successfully.');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleteError(null);
    setDeleting(true);
    try {
      await api.deleteAccount();
      setShowDeleteModal(false);
      onAccountDeleted();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete account right now.'
      );
    } finally {
      setDeleting(false);
    }
  }

  const joinedDate = new Date(user.createdAt).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div className="border-b border-[#DCE7F3] pb-5">
        <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0F223A]">
          User Profile
        </h1>
        <p className="mt-1 text-sm text-[#475D78]">
          Manage your account details, password, and session preferences.
        </p>
      </div>

      {/* Account Details */}
      <section className="rounded-2xl border border-[#DCE7F3] bg-white p-6">
        <h2 className="font-display text-base font-semibold text-[#0F223A]">
          Account Details
        </h2>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#647C99]">
          <span>Member since {joinedDate}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {totalCorrections}{' '}
            {totalCorrections === 1 ? 'saved correction' : 'saved corrections'}
          </span>
        </div>

        <form onSubmit={handleSaveName} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-[#C4D7EC] bg-white px-3.5 py-2.5 text-sm text-[#0F223A] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                className="w-full rounded-lg border border-[#DCE7F3] bg-[#F4F8FD] px-3.5 py-2.5 text-sm text-[#475D78]"
              />
            </div>
          </div>

          {nameError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{nameError}</span>
            </div>
          )}

          {nameSuccess && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{nameSuccess}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={savingName}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D63DC] px-4 py-2 text-sm font-medium text-white hover:bg-[#154FB5] disabled:opacity-60"
            >
              {savingName && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-[#DCE7F3] bg-white p-6">
        <h2 className="font-display text-base font-semibold text-[#0F223A]">
          Change Password
        </h2>
        <p className="mt-1 text-xs text-[#647C99]">
          Use a strong password of at least 8 characters.
        </p>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-sm font-medium text-[#0F223A]"
            >
              Current Password
            </label>
            <div className="relative max-w-md">
              <input
                id="current-password"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#C4D7EC] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F223A] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
              />
              <button
                type="button"
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowCurrent((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#647C99] hover:text-[#0F223A]"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#C4D7EC] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F223A] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
                />
                <button
                  type="button"
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNew((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#647C99] hover:text-[#0F223A]"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="mb-1.5 block text-sm font-medium text-[#0F223A]"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-password"
                type={showNew ? 'text' : 'password'}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#C4D7EC] bg-white px-3.5 py-2.5 text-sm text-[#0F223A] focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]"
              />
            </div>
          </div>

          {passwordError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          {passwordSuccess && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] hover:bg-[#F0F6FC] disabled:opacity-60"
            >
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* Session & Danger Zone */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#DCE7F3] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0F223A]">
            Session &amp; Account Removal
          </h2>
          <p className="mt-1 text-xs text-[#647C99]">
            Sign out of this device or permanently delete your account and saved
            corrections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] hover:bg-[#F0F6FC] whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setShowDeleteModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </section>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F223A]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={() => !deleting && setShowDeleteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#DCE7F3] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3
                id="delete-account-title"
                className="font-display text-lg font-semibold text-[#0F223A]"
              >
                Delete your account?
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg p-1.5 text-[#647C99] hover:bg-[#F0F6FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475D78]">
              This will permanently remove your profile ({user.email}) and all saved
              correction history. This cannot be undone.
            </p>
            {deleteError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {deleteError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg border border-[#C4D7EC] bg-white px-4 py-2 text-sm font-medium text-[#0F223A] hover:bg-[#F0F6FC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
