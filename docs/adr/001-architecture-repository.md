# ADR 001 - Architecture Repository

Décider l'accès aux données via des interfaces dans `src/data/repositories/`.

Le frontend utilisera des mocks puis des implémentations Supabase derrière les mêmes contrats. Les composants et les Server Actions ne connaîtront jamais Supabase.
