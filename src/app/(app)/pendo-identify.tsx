'use client';

import { useEffect } from 'react';

// Rendered by the signed-in layout, which is the first place the signed-in
// user's identity is available after login or registration.
export default function PendoIdentify({
  id,
  email,
  fullName,
  userType,
  parentId,
  createdAt,
}: {
  id: string;
  email: string | null;
  fullName: string | null;
  userType: string;
  parentId: number | null;
  createdAt: string | null;
}) {
  useEffect(() => {
    pendo.identify({
      visitor: {
        id,
        email,
        full_name: fullName,
        userType,
        parentId,
        createdAt,
      },
    });
  }, [id, email, fullName, userType, parentId, createdAt]);

  return null;
}
