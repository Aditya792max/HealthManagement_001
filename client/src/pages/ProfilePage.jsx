import { useMemo } from 'react';
import useAuth from '../hooks/useAuth';

function ProfilePage() {
  const { user } = useAuth();

  const profileFields = useMemo(
    () => [
      ['Name', user?.name],
      ['Email', user?.email],
      ['Role', user?.role],
      ['Phone', user?.phone],
      ['Address', user?.address],
    ],
    [user],
  );

  return (
    <section>
      <h2>Profile</h2>
      <div className="card">
        <ul className="list">
          {profileFields.map(([label, value]) => (
            <li key={label}>
              <strong>{label}</strong>
              <span>{value || '-'}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default ProfilePage;
