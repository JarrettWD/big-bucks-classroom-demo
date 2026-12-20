import { describe, expect, it } from 'vitest';
import { describeActivity, type ActivityRow } from './activityText';

const row = (r: Partial<ActivityRow>): ActivityRow => ({
  item_key: 'k',
  at: '2117-10-01T06:00:00Z',
  on_day: '2117-10-01',
  kind: 'deposit',
  request_type: null,
  amount_cents: 1000,
  fund_id: null,
  gic_id: null,
  gic_term: null,
  rate: null,
  units: null,
  unit_price: null,
  note: null,
  transaction_ids: [1],
  request_id: null,
  ...r,
});

describe('history lines', () => {
  it.each([
    [{ kind: 'deposit', amount_cents: 60000 }, 'Money in', '+$600.00', 'in'],
    [{ kind: 'withdraw', amount_cents: 2000 }, 'Money out', '−$20.00', 'out'],
    [{ kind: 'interest', amount_cents: 56 }, 'Savings interest', '+$0.56', 'in'],
    [
      { kind: 'gic_interest', amount_cents: 11, gic_term: 1 },
      'Interest from your 1-month GIC',
      '+$0.11',
      'in',
    ],
    [
      { kind: 'dividend', amount_cents: 36, fund_id: 'canada' },
      'Dividend from Canada Fund',
      '+$0.36',
      'in',
    ],
    [
      { kind: 'gic_buy', amount_cents: 15000, gic_term: 6, rate: '4.000' },
      'Bought a 6-month GIC at 4.0%',
      '$150.00',
      'move',
    ],
    [
      { kind: 'gic_renew', amount_cents: 10021, gic_term: 1, rate: '2.500' },
      'Renewed: a new 1-month GIC at 2.5%',
      '$100.21',
      'move',
    ],
    [
      { kind: 'gic_to_savings', amount_cents: 10042, note: 'Moved your matured GIC to savings.' },
      'GIC moved to savings',
      '$100.42',
      'move',
    ],
    [
      {
        kind: 'gic_to_savings',
        amount_cents: 500,
        note: 'Moved to savings automatically: no choice was made within 7 days.',
      },
      'GIC moved to savings automatically',
      '$5.00',
      'move',
    ],
    [{ kind: 'gic_break', amount_cents: 5000 }, 'Broke a GIC early', '$50.00', 'move'],
    [
      { kind: 'fund_buy', amount_cents: 10000, fund_id: 'big' },
      'Bought Big Companies Fund',
      '$100.00',
      'move',
    ],
    [
      { kind: 'fund_sell', amount_cents: 3000, fund_id: 'tech' },
      'Sold Tech Fund',
      '$30.00',
      'move',
    ],
    [
      { kind: 'request_pending', request_type: 'deposit', amount_cents: 5000 },
      'Deposit requested',
      '$50.00',
      'waiting',
    ],
    [
      { kind: 'request_pending', request_type: 'sell', amount_cents: null, fund_id: 'canada' },
      'Selling Canada Fund',
      'All of it',
      'waiting',
    ],
    [
      {
        kind: 'request_declined',
        request_type: 'deposit',
        amount_cents: 50000,
        note: "Let's talk.",
      },
      'Your teacher declined this request (money in)',
      '$500.00',
      'declined',
    ],
    [
      { kind: 'correction', amount_cents: -25, note: 'Fixed a double posting.' },
      'A correction',
      '−$0.25',
      'out',
    ],
  ] as [Partial<ActivityRow>, string, string, string][])('%o', (r, title, amount, tone) => {
    const line = describeActivity(row(r));
    expect(line.title).toBe(title);
    expect(line.amount).toBe(amount);
    expect(line.tone).toBe(tone);
  });

  it('shows the teacher’s reason on a declined request', () => {
    expect(
      describeActivity(
        row({ kind: 'request_declined', request_type: 'deposit', note: 'Not this week.' }),
      ).detail,
    ).toBe('Your teacher says: “Not this week.”');
  });

  it('a waiting deposit waits for the teacher', () => {
    expect(describeActivity(row({ kind: 'request_pending', request_type: 'deposit' })).detail).toBe(
      'Waiting for your teacher',
    );
  });

  it('pending trades wait for the market close', () => {
    expect(
      describeActivity(row({ kind: 'request_pending', request_type: 'buy', fund_id: 'big' }))
        .detail,
    ).toBe('Waiting for the market close');
  });

  it('a pending trade shows the data’s own waiting line', () => {
    const note = 'Waiting for the next market close';
    expect(
      describeActivity(row({ kind: 'request_pending', request_type: 'sell', fund_id: 'big', note }))
        .detail,
    ).toBe(note);
  });

  it('leaves out the hour of the close, which changes from year to year', () => {
    for (const hour of ['2:00', '3:00'])
      expect(
        describeActivity(
          row({
            kind: 'request_pending',
            request_type: 'buy',
            fund_id: 'big',
            on_day: '2115-01-01',
            note: `Waiting for tomorrow's ${hour} pm close (Jan 2) · asked Jan 1`,
          }),
        ).detail,
      ).toBe(
        "Goes through at the day's close on Year 1, Month 1, day 2 · asked Year 1, Month 1, day 1",
      );
  });

  it('a corrected-close line shows the units added, with its working kept for the details', () => {
    const line = describeActivity(
      row({
        kind: 'correction',
        item_key: 'fix:close:tech:2117-11-05:35',
        amount_cents: 0,
        units: '0.00003646',
        note: 'The Tech Fund close for Nov 5 was fixed to $647.05. …',
        fixes: 'Bought Tech Fund on Nov 5',
      }),
    );
    expect(line.amount).toBe('+0.00003646 units');
    expect(line.detail).toBeNull();
    expect(line.title).toBe('A correction · fixes Bought Tech Fund on Year 3, Month 11, day 5');
    expect(line.tone).toBe('in');
  });

  it('a tiny unit amount still shows 8 decimal places', () => {
    expect(
      describeActivity(
        row({
          kind: 'correction',
          item_key: 'fix:close:big:2118-03-10:7',
          amount_cents: 0,
          units: 3.7e-7,
        }),
      ).amount,
    ).toBe('+0.00000037 units');
  });

  it('a corrected-close money line shows its cents', () => {
    expect(
      describeActivity(
        row({ kind: 'correction', item_key: 'fix:close:canada:2118-03-12:9', amount_cents: 6 }),
      ).amount,
    ).toBe('+$0.06');
  });

  it('every line keeps the date the data gave it', () => {
    expect(describeActivity(row({ on_day: '2117-09-05' })).day).toBe('2117-09-05');
  });
});

describe('a correction names what it fixes', () => {
  const fix = (fixes: string | null) =>
    describeActivity(row({ kind: 'correction', amount_cents: 124, note: 'Short', fixes }));
  it('in its title', () => {
    expect(fix('Savings interest on Oct 1').title).toBe(
      'A correction · fixes Savings interest on Year 3, Month 10, day 1',
    );
    expect(fix('your question from Oct 3').title).toBe(
      'A correction · about your question from Year 3, Month 10, day 3',
    );
    expect(fix(null).title).toBe('A correction');
    expect(fix('Savings interest on Oct 1').detail).toBe('Short');
    expect(fix('Savings interest on Oct 1').amount).toBe('+$1.24');
  });
});
