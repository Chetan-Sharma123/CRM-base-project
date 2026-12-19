import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function VerifyAccount() {
  const { token } = useParams();
  const [status, setStatus] = useState({ loading: true, message: '', error: '' });
  const verifiedTokenRef = useRef(null);
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;

    if (verifiedTokenRef.current !== token) {
      verifiedTokenRef.current = token;

      async function verify() {
        try {
          const response = await api.get(`/auth/verify/${token}`);
          if (isMountedRef.current) {
            setStatus({ loading: false, message: response.data.message, error: '' });
          }
        } catch (err) {
          if (isMountedRef.current) {
            setStatus({ loading: false, message: '', error: getErrorMessage(err) });
          }
        }
      }

      verify();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [token]);

  return (
    <div className="auth-wrapper">
      <div className="auth-card text-center">
        <h2 className="mb-3">Account Verification</h2>
        {status.loading ? (
          <LoadingSpinner label="Verifying your account..." />
        ) : (
          <>
            <AlertMessage type="success" message={status.message} />
            <AlertMessage type="danger" message={status.error} />
            <Link to="/login" className="btn btn-primary w-100 mt-2">
              Go to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
