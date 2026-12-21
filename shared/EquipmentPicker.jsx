import { EQUIPMENT, GROUPS, OTHER, emptyEquipment, findBrand } from './equipment.js'

// Step 1: pick a brand. Step 2: models for that brand appear. "Other / not listed" lets them type their own.
// `value` is { brand, brandOther, model, modelOther, year }. Use equipmentLabel(value) to turn it into text.
export default function EquipmentPicker({ value, onChange, required = true, showYear = true }) {
  const v = { ...emptyEquipment, ...value }
  const set = patch => onChange({ ...v, ...patch })
  const known = findBrand(v.brand)

  return (
    <>
      <label>Brand
        <select value={v.brand} required={required} onChange={e => set({ brand: e.target.value, model: '', modelOther: '', brandOther: '' })}>
          <option value="">Choose a brand</option>
          {GROUPS.map(g => (
            <optgroup key={g} label={g}>
              {EQUIPMENT.filter(b => b.group === g).map(b => <option key={b.brand} value={b.brand}>{b.brand}</option>)}
            </optgroup>
          ))}
          <option value={OTHER}>{OTHER}</option>
        </select>
      </label>

      {v.brand === OTHER && (
        <label>Type your brand
          <input value={v.brandOther} onChange={e => set({ brandOther: e.target.value })} maxLength={80} required={required} />
        </label>
      )}

      {v.brand && (
        <label>Model
          {known ? (
            <select value={v.model} required={required} onChange={e => set({ model: e.target.value, modelOther: '' })}>
              <option value="">Choose a model</option>
              {Object.entries(known.series).map(([series, models]) => (
                <optgroup key={series} label={series}>
                  {models.map(m => <option key={series + m} value={m}>{m}</option>)}
                </optgroup>
              ))}
              <option value={OTHER}>{OTHER}</option>
            </select>
          ) : (
            <input value={v.modelOther} onChange={e => set({ model: OTHER, modelOther: e.target.value })} maxLength={80} placeholder="Model, or leave blank if you are not sure" />
          )}
        </label>
      )}

      {known && v.model === OTHER && (
        <label>Type your model
          <input value={v.modelOther} onChange={e => set({ modelOther: e.target.value })} maxLength={80} required={required} />
        </label>
      )}

      {showYear && v.brand && (
        <label>Year (if you know it)
          <input value={v.year} onChange={e => set({ year: e.target.value.replace(/[^\d]/g, '').slice(0, 4) })} inputMode="numeric" placeholder="e.g. 2008" />
        </label>
      )}
    </>
  )
}
