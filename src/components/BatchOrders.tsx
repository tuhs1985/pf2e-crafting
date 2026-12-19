import type { BatchControls } from "../hooks/useOrderSession";
import { orderConflicts, orderEndDate } from "../utils/batchOrders";

export default function BatchOrders({ batch }: { batch: BatchControls }) {
  const { orders, editingId, pending, edit, remove, allowOverlap, dismissOverlap } = batch;
  const pendingConflicts = pending ? orderConflicts(pending, orders) : [];

  function editDates() {
    dismissOverlap();
    document.getElementById("craft-start-date")?.focus();
  }

  return (
    <section className="batch-card" aria-label="Batch orders">
      <fieldset className="form-section batch-orders">
        <legend>{editingId ? "Batch orders — editing" : "Batch orders"}</legend>
        {!orders.length && <p>Use Add to batch on the crafting form. This batch and draft stay in this browser until cleared.</p>}
        {pending && <div className="batch-conflict" role="alert">
          <p>This order overlaps:</p>
          <ul>{pendingConflicts.map(order =>
            <li key={order.id}>{order.input.itemName}: {order.input.startDate} to {orderEndDate(order.input)}</li>
          )}</ul>
          <div className="batch-actions">
            <button type="button" onClick={editDates}>Edit dates</button>
            <button type="button" onClick={allowOverlap}>Add anyway</button>
          </div>
        </div>}
        <ol>{orders.map((order, index) => {
          const conflicts = orderConflicts(order, orders);
          return <li key={order.id} className={editingId === order.id ? "batch-order editing" : "batch-order"}>
            <strong>{index + 1}. {order.input.quantity} × {order.input.itemName}</strong>
            <span>{order.input.clientName || (order.input.clientDiscordId ? `Discord ID ${order.input.clientDiscordId}` : "No client")}</span>
            <span>{order.input.startDate} to {orderEndDate(order.input)}</span>
            {conflicts.length > 0 && <span className="batch-overlap">
              {order.overlapAllowed ? "Overlap allowed" : "Overlaps an allowed order"}
            </span>}
            <div className="batch-actions">
              <button type="button" onClick={() => edit(order)}>Edit</button>
              <button type="button" onClick={() => remove(order)}>Remove</button>
            </div>
          </li>;
        })}</ol>
      </fieldset>
    </section>
  );
}
