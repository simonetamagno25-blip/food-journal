import { AUTO_BACKUP_KEEP, planAutoBackup } from '../src/domain/autoBackupPlan';

test('first backup of the day is written', () => {
  const plan = planAutoBackup([], '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.filename).toBe('auto-20260701.json');
  expect(plan.toDelete).toEqual([]);
});

test('second run on the same day is skipped', () => {
  const plan = planAutoBackup(['auto-20260701.json'], '20260701');
  expect(plan.skip).toBe(true);
});

test('keeps only the newest AUTO_BACKUP_KEEP files', () => {
  const existing = [
    'auto-20260625.json', 'auto-20260626.json', 'auto-20260627.json',
    'auto-20260628.json', 'auto-20260629.json',
  ];
  const plan = planAutoBackup(existing, '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.toDelete).toEqual(['auto-20260625.json']);
  expect(AUTO_BACKUP_KEEP).toBe(5);
});

test('ignores foreign files in the directory', () => {
  const plan = planAutoBackup(['notes.txt', 'auto-20260630.json'], '20260701');
  expect(plan.skip).toBe(false);
  expect(plan.toDelete).toEqual([]);
});
