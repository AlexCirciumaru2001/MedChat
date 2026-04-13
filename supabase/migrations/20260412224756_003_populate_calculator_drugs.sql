/*
  # Populate Pediatric Antibiotic Calculator Data

  Based on "Tratatul Doina Anca Plesca" - essential antibiotics for pediatrics
*/

INSERT INTO calculator_drugs (drug_name, generic_name, age_range, dose_per_kg, frequency, max_dose, max_daily_dose, notes, source) VALUES
('Amoxicilina', 'amoxicillin', 'All ages', '20-40 mg/kg', '3 times daily', 'single dose', '3000 mg/day', 'First-line for infections', 'Tratatul Doina Anca Plesca'),
('Amoxicilina + Ac. Clavulanic', 'amoxicillin-clavulanic acid', 'All ages', '20-40 mg/kg', '3 times daily', 'single dose', '3000 mg/day', 'Beta-lactamase inhibitor added', 'Tratatul Doina Anca Plesca'),
('Cefixima', 'cefixime', 'All ages', '8 mg/kg', '2 times daily', 'single dose', '400 mg/day', 'Third generation cephalosporin', 'Tratatul Doina Anca Plesca'),
('Cefotaxim', 'cefotaxime', 'All ages', '50-100 mg/kg', '4 times daily', 'single dose', '12000 mg/day', 'IV/IM for serious infections', 'Tratatul Doina Anca Plesca'),
('Ceftriaxon', 'ceftriaxone', 'All ages', '50-80 mg/kg', '2 times daily', 'single dose', '4000 mg/day', 'Long-acting third generation', 'Tratatul Doina Anca Plesca'),
('Azitromicina', 'azithromycin', 'All ages', '10 mg/kg first day, 5 mg/kg', '1 time daily', 'single dose', '500 mg first day', 'Macrolide antibiotic', 'Tratatul Doina Anca Plesca'),
('Claritromicina', 'clarithromycin', 'All ages', '7.5 mg/kg', '2 times daily', 'single dose', '500 mg/day', 'Macrolide alternative', 'Tratatul Doina Anca Plesca'),
('Penicilina V', 'phenoxymethylpenicillin', '1 month - 12 years', '12.5 mg/kg', '3-4 times daily', 'single dose', '1000 mg/day', 'Oral penicillin', 'Tratatul Doina Anca Plesca'),
('Benzilpenicilina', 'penicillin G', 'All ages', '50000-100000 UI/kg', 'IV 4 times daily', 'single dose', 'dependent on indication', 'IV for serious infections', 'Tratatul Doina Anca Plesca'),
('Flucloxacilina', 'flucloxacillin', 'All ages', '12.5-50 mg/kg', '3-4 times daily', 'single dose', '4000 mg/day', 'For staph infections', 'Tratatul Doina Anca Plesca'),
('Trimetoprim-Sulfametoxazol', 'trimethoprim-sulfamethoxazole', 'All ages', '8 mg/kg (TMP)', '2 times daily', 'single dose', '320 mg/day', 'For UTI and respiratory', 'Tratatul Doina Anca Plesca'),
('Fluoroquinolone - Levofloxacina', 'levofloxacin', '6+ months', '10 mg/kg', '1-2 times daily', 'single dose', '500 mg/day', 'Reserved for severe cases', 'Tratatul Doina Anca Plesca'),
('Metronidazol', 'metronidazole', 'All ages', '10-15 mg/kg', '3 times daily', 'single dose', '1500 mg/day', 'For anaerobes and protozoa', 'Tratatul Doina Anca Plesca'),
('Gentamicina', 'gentamicin', 'Newborn - 8 mg/kg/48h', '2.5 mg/kg', 'IV 3 times daily', 'single dose', 'Watch levels', 'Aminoglycoside - monitor', 'Tratatul Doina Anca Plesca'),
('Doxycyclina', 'doxycycline', '8+ years', '2-5 mg/kg', '2 times daily', 'single dose', '200 mg/day', 'Avoid under 8 years', 'Tratatul Doina Anca Plesca');
