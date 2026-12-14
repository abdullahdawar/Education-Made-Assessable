ALTER TABLE v2_assessments
  DROP CHECK v2_assessments_chk_1,
  ADD CONSTRAINT v2_assessments_chk_1 CHECK (slot BETWEEN 1 AND 5);
