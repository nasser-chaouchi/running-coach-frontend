import { useEffect, useState } from 'react';
import { subscribeWaking } from '../services/api';

export default function WakeBanner() {
  const [waking, setWaking] = useState(false);
  useEffect(() => subscribeWaking(setWaking), []);
  if (!waking) return null;
  return (
    <div className="wake" role="status">
      Le serveur se réveille après une période d’inactivité. Cela peut prendre jusqu’à une minute.
    </div>
  );
}
