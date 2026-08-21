import cron from "node-cron";
import RecurringTransaction from "../models/RecurringTransaction.js";
import Transaction from "../models/Transaction.js";

function nextDate(date, frequency) {
  const d = new Date(date);

  if (frequency === "Daily") {
    d.setDate(d.getDate() + 1);
  }

  if (frequency === "Weekly") {
    d.setDate(d.getDate() + 7);
  }

  if (frequency === "Monthly") {
    d.setMonth(d.getMonth() + 1);
  }

  if (frequency === "Yearly") {
    d.setFullYear(d.getFullYear() + 1);
  }

  return d;
}

export function startRecurringJob() {
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();

      const items =
        await RecurringTransaction.find({
          active: true,
          nextOccurrence: {
            $lte: now
          }
        });

      for (const item of items) {
        let occurrence = new Date(item.nextOccurrence);

        while (occurrence <= now) {
          await Transaction.create({
            user: item.user,
            amount: item.amount,
            type: item.type,
            category: item.category,
            account: item.account,
            note: item.note,
            date: occurrence,
            recurring: true
          });

          occurrence =
            nextDate(occurrence, item.frequency);
        }

        item.nextOccurrence = occurrence;
        await item.save();
      }
    } catch (err) {
      console.error("Recurring job:", err);
    }
  });
}