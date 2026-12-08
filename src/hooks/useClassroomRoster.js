import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useClassroomRoster(enabled = true) {
  const [halqat, setHalqat] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedHalqaId, setSelectedHalqaId] = useState('all');

  const reloadRoster = useCallback(async () => {
    if (!enabled || !supabase) return;
    const [{ data: halqaRows }, { data: studentRows }] = await Promise.all([
      supabase.from('halqat').select('*').order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, role, halqa_id')
        .eq('role', 'student')
        .order('full_name', { ascending: true })
    ]);
    if (halqaRows) setHalqat(halqaRows);
    if (studentRows) setStudents(studentRows);
  }, [enabled]);

  useEffect(() => {
    reloadRoster();
  }, [reloadRoster]);

  const filteredStudents = useMemo(() => {
    if (selectedHalqaId === 'all') return students;
    return students.filter((s) => s.halqa_id === selectedHalqaId);
  }, [students, selectedHalqaId]);

  return {
    halqat,
    setHalqat,
    students,
    setStudents,
    selectedHalqaId,
    setSelectedHalqaId,
    filteredStudents,
    reloadRoster
  };
}
