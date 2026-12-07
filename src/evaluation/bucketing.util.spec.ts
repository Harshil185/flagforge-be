import { computeBucket, matchesRule } from "./bucketing.util.js";

describe('Deterministic Bucketing & Rule Engine', () => {
  it('returns the exact same bucket (0-99) for the same flagKey and userId', () => {
    const first = computeBucket('new-upi-checkout', 'user_42');
    const second = computeBucket('new-upi-checkout', 'user_42');
    const third = computeBucket('new-upi-checkout', 'user_42');

    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(100);
    expect(first).toBe(second);
    expect(second).toBe(third);
  });

  it('distributes 1,000 users roughly evenly around a 50% rollout threshold', () => {
    let enabledCount = 0;
    for (let i = 0; i < 1000; i++) {
      if (computeBucket('canary-feature', `user_${i}`) < 50) {
        enabledCount++;
      }
    }
    // Statistically expected ~500; allow 430-570 tolerance
    expect(enabledCount).toBeGreaterThan(430);
    expect(enabledCount).toBeLessThan(570);
  });

  it('matches EQUALS, IN, and ENDS_WITH targeting rules case-insensitively', () => {
    expect(
      matchesRule(
        { id: 'r1', attribute: 'region', operator: 'EQUALS', values: ['IN'], priority: 1 },
        { region: 'in' },
      ),
    ).toBe(true);

    expect(
      matchesRule(
        { id: 'r2', attribute: 'plan', operator: 'IN', values: ['pro', 'enterprise'], priority: 1 },
        { plan: 'Enterprise' },
      ),
    ).toBe(true);

    expect(
      matchesRule(
        { id: 'r3', attribute: 'email', operator: 'ENDS_WITH', values: ['@company.com'], priority: 1 },
        { email: 'harshil@company.com' },
      ),
    ).toBe(true);

    expect(
      matchesRule(
        { id: 'r4', attribute: 'plan', operator: 'IN', values: ['pro'], priority: 1 },
        { plan: 'free' },
      ),
    ).toBe(false);
  });
});