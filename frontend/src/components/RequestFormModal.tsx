import type { FormEvent, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { PurchaseRequest, RequestFormValues } from '../types';

interface RequestFormModalProps {
  mode: 'create' | 'edit';
  open: boolean;
  request?: PurchaseRequest | null;
  defaultRequesterName: string;
  onClose: () => void;
  onSave: (values: RequestFormValues) => Promise<void>;
  saving: boolean;
}

const defaultValues = (requesterName: string): RequestFormValues => ({
  requesterName,
  department: '',
  costCenter: '',
  vendorName: '',
  itemDescription: '',
  category: '',
  quantity: 1,
  unitPrice: 0,
  currency: 'EUR',
  justification: '',
  requestDate: new Date().toISOString().slice(0, 10),
  neededByDate: '',
  priority: 'Medium'
});

export function RequestFormModal(props: RequestFormModalProps) {
  const [formValues, setFormValues] = useState<RequestFormValues>(defaultValues(props.defaultRequesterName));
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (props.request) {
      setFormValues({
        requesterName: props.request.requesterName,
        department: props.request.department,
        costCenter: props.request.costCenter,
        vendorName: props.request.vendorName,
        itemDescription: props.request.itemDescription,
        category: props.request.category,
        quantity: Number(props.request.quantity),
        unitPrice: Number(props.request.unitPrice),
        currency: props.request.currency,
        justification: props.request.justification,
        requestDate: props.request.requestDate,
        neededByDate: props.request.neededByDate,
        priority: props.request.priority
      });
      setErrorMessage('');
      return;
    }

    setFormValues(defaultValues(props.defaultRequesterName));
    setErrorMessage('');
  }, [props.request, props.defaultRequesterName]);

  if (!props.open) {
    return null;
  }

  const totalAmount = Number((formValues.quantity * formValues.unitPrice).toFixed(2));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formValues.department || !formValues.vendorName || !formValues.itemDescription || !formValues.neededByDate) {
      setErrorMessage('Please complete the required fields before saving.');
      return;
    }

    setErrorMessage('');
    await props.onSave(formValues);
  };

  return (
    <div className="drawer-backdrop" role="presentation" onClick={props.onClose}>
      <div className="modal-panel" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <p className="eyebrow">{props.mode === 'create' ? 'New Purchase Request' : 'Edit Purchase Request'}</p>
            <h3>{props.mode === 'create' ? 'Create a new request draft' : 'Update request details'}</h3>
          </div>
          <button type="button" className="text-button" onClick={props.onClose}>
            Close
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <Field label="Requester Name">
            <input
              value={formValues.requesterName}
              onChange={(event) => setFormValues({ ...formValues, requesterName: event.target.value })}
            />
          </Field>
          <Field label="Department">
            <input
              required
              value={formValues.department}
              onChange={(event) => setFormValues({ ...formValues, department: event.target.value })}
            />
          </Field>
          <Field label="Cost Center">
            <input
              required
              value={formValues.costCenter}
              onChange={(event) => setFormValues({ ...formValues, costCenter: event.target.value })}
            />
          </Field>
          <Field label="Vendor Name">
            <input
              required
              value={formValues.vendorName}
              onChange={(event) => setFormValues({ ...formValues, vendorName: event.target.value })}
            />
          </Field>
          <Field label="Category">
            <input
              required
              value={formValues.category}
              onChange={(event) => setFormValues({ ...formValues, category: event.target.value })}
            />
          </Field>
          <Field label="Priority">
            <select
              value={formValues.priority}
              onChange={(event) =>
                setFormValues({ ...formValues, priority: event.target.value as RequestFormValues['priority'] })
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input
              type="number"
              min="1"
              step="1"
              value={formValues.quantity}
              onChange={(event) =>
                setFormValues({ ...formValues, quantity: Number(event.target.value || 0) })
              }
            />
          </Field>
          <Field label="Unit Price">
            <input
              type="number"
              min="0"
              step="0.01"
              value={formValues.unitPrice}
              onChange={(event) =>
                setFormValues({ ...formValues, unitPrice: Number(event.target.value || 0) })
              }
            />
          </Field>
          <Field label="Currency">
            <select
              value={formValues.currency}
              onChange={(event) => setFormValues({ ...formValues, currency: event.target.value })}
            >
              <option>EUR</option>
              <option>USD</option>
              <option>GBP</option>
            </select>
          </Field>
          <Field label="Request Date">
            <input
              type="date"
              value={formValues.requestDate}
              onChange={(event) => setFormValues({ ...formValues, requestDate: event.target.value })}
            />
          </Field>
          <Field label="Needed By Date">
            <input
              required
              type="date"
              value={formValues.neededByDate}
              onChange={(event) => setFormValues({ ...formValues, neededByDate: event.target.value })}
            />
          </Field>
          <Field label="Auto Total">
            <div className="calculated-field">
              {totalAmount.toLocaleString('en-GB', { minimumFractionDigits: 2 })} {formValues.currency}
            </div>
          </Field>

          <Field label="Item Description" fullWidth>
            <input
              required
              value={formValues.itemDescription}
              onChange={(event) => setFormValues({ ...formValues, itemDescription: event.target.value })}
            />
          </Field>

          <Field label="Business Justification" fullWidth>
            <textarea
              required
              rows={4}
              value={formValues.justification}
              onChange={(event) => setFormValues({ ...formValues, justification: event.target.value })}
            />
          </Field>

          {errorMessage ? <div className="inline-error">{errorMessage}</div> : null}

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={props.onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-button">
              {props.saving ? 'Saving...' : props.mode === 'create' ? 'Save Draft' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  fullWidth = false
}: {
  label: string;
  children: ReactNode;
  fullWidth?: boolean;
}) {
  return (
    <label className={`form-field ${fullWidth ? 'full-width' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
