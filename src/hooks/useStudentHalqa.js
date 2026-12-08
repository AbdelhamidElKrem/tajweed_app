import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useStudentHalqa(halqaId) {
  const [halqa, setHalqa] = useState(null);
  const [loading, setLoading] = useState(Boolean(halqaId));

  const reloadHalqa = useCallback(async () => {
    if (!supabase || !halqaId) {
      setHalqa(null);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('halqat')
      .select('*')
      .eq('id', halqaId)
      .maybeSingle();

    if (!error && data) {
      setHalqa(data);
    }
    setLoading(false);
  }, [halqaId]);

  useEffect(() => {
    reloadHalqa();
  }, [reloadHalqa]);

  useEffect(() => {
    if (!supabase || !halqaId) return undefined;

    const channel = supabase
      .channel(`halqa-sync-${halqaId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'halqat',
          filter: `id=eq.${halqaId}`
        },
        (payload) => {
          if (payload?.new) setHalqa(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [halqaId]);

  return { halqa, loading, reloadHalqa };
}
