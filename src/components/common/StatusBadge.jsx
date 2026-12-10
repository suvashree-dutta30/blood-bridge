import React from 'react';
import { getStatusVariant } from '../../utils/formatters';

export default function StatusBadge({ status, variant }) {
  const resolvedVariant = variant || getStatusVariant(status);
  return <span className={`badge badge-${resolvedVariant}`}>{status}</span>;
}
