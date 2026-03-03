
-- License Knowledge Base: structured license database powering matching logic
CREATE TABLE public.license_knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  license_name TEXT NOT NULL,
  short_name TEXT,
  category TEXT NOT NULL DEFAULT 'Other',
  applicable_states TEXT[] DEFAULT '{}',
  applicable_industry_tags TEXT[] DEFAULT '{}',
  applicable_entity_types TEXT[] DEFAULT '{}',
  issuing_authority TEXT,
  authority_url TEXT,
  required_documents TEXT[] DEFAULT '{}',
  processing_time_days INTEGER,
  fee_range_min NUMERIC DEFAULT 0,
  fee_range_max NUMERIC DEFAULT 0,
  validity_years INTEGER,
  renewal_rules TEXT,
  employee_threshold_min INTEGER,
  employee_threshold_max INTEGER,
  legal_basis TEXT,
  applicability_type TEXT NOT NULL DEFAULT 'required',
  conditions JSONB DEFAULT '{}',
  application_steps TEXT[] DEFAULT '{}',
  ca_cs_recommended BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.license_knowledge_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read license knowledge base" ON public.license_knowledge_base FOR SELECT USING (true);

-- Seed with comprehensive Indian regulatory licenses
INSERT INTO public.license_knowledge_base (license_name, short_name, category, applicable_states, applicable_industry_tags, applicable_entity_types, issuing_authority, authority_url, required_documents, processing_time_days, fee_range_min, fee_range_max, validity_years, renewal_rules, employee_threshold_min, employee_threshold_max, legal_basis, applicability_type, application_steps, ca_cs_recommended) VALUES
-- Trade & Municipal
('Shops and Establishment Registration', 'S&E', 'Trade & Municipal', '{}', '{}', '{}', 'State Labour Department / Municipal Corporation', 'https://shramsuvidha.gov.in', ARRAY['Certificate of Incorporation', 'Address Proof of Premises', 'PAN Card', 'Aadhaar of Proprietor/Director', 'Rent Agreement/Ownership Proof', 'Passport-size Photos'], 15, 200, 5000, 5, 'Renew before expiry. Some states have lifetime validity.', NULL, NULL, 'Shops and Establishments Act (State-specific)', 'required', ARRAY['Visit state labour portal or municipal corporation office', 'Fill application form with business details', 'Upload required documents', 'Pay applicable fees', 'Receive registration certificate'], false),

('Trade License', 'TL', 'Trade & Municipal', '{}', '{}', '{}', 'Municipal Corporation / Panchayat', NULL, ARRAY['PAN Card', 'Address Proof', 'Rent Agreement', 'Identity Proof', 'NOC from Fire Department (if applicable)', 'Building Approval Plan'], 30, 500, 25000, 1, 'Annual renewal required before expiry.', NULL, NULL, 'Municipal Corporation Act (State-specific)', 'required', ARRAY['Apply at local municipal corporation', 'Submit required documents', 'Pay trade license fee', 'Inspection may be conducted', 'License issued after verification'], false),

-- Food Safety
('FSSAI Registration / License', 'FSSAI', 'Food Safety', '{}', ARRAY['food', 'restaurant', 'catering', 'food_processing', 'food_delivery'], '{}', 'Food Safety and Standards Authority of India', 'https://foscos.fssai.gov.in', ARRAY['Form A/B', 'Photo ID of Proprietor/Director', 'Proof of Premises', 'Food Safety Management Plan', 'List of Food Products', 'NOC from Municipality', 'Water Test Report'], 60, 100, 7500, 5, 'Renew 30 days before expiry via FoSCoS portal.', NULL, NULL, 'Food Safety and Standards Act, 2006', 'conditional', ARRAY['Determine type: Registration (<12L turnover) or License (>12L)', 'Register on FoSCoS portal', 'Fill Form A (Registration) or Form B (License)', 'Upload documents and pay fees', 'Inspection for license applications', 'Certificate issued'], false),

-- Factory & Labour
('Factory License', 'FL', 'Factory & Labour', '{}', ARRAY['manufacturing', 'production', 'assembly'], '{}', 'Chief Inspector of Factories (State)', NULL, ARRAY['Factory Plan/Layout', 'NOC from Pollution Control Board', 'Fire NOC', 'Stability Certificate', 'List of Machinery', 'Employee Details', 'Building Completion Certificate'], 90, 5000, 50000, NULL, 'Annual renewal required. Renewal fee depends on workers and HP.', 10, NULL, 'Factories Act, 1948', 'conditional', ARRAY['Apply to Chief Inspector of Factories', 'Submit factory plan and safety documents', 'Get NOC from fire and pollution boards', 'Pay applicable fees', 'Site inspection by factory inspector', 'License granted after compliance verification'], true),

('Professional Tax Registration', 'PT', 'Factory & Labour', ARRAY['maharashtra', 'karnataka', 'west_bengal', 'andhra_pradesh', 'telangana', 'madhya_pradesh', 'kerala', 'assam', 'meghalaya', 'tripura', 'odisha', 'tamil_nadu', 'gujarat', 'jharkhand', 'bihar', 'chhattisgarh', 'sikkim', 'manipur', 'mizoram', 'nagaland'], '{}', '{}', 'State Commercial Tax Department', NULL, ARRAY['PAN Card', 'Certificate of Incorporation', 'Address Proof', 'Salary Register', 'Bank Statement'], 15, 0, 2500, NULL, 'Monthly/Annual deposit. Self-renewing registration.', NULL, NULL, 'State Professional Tax Act', 'conditional', ARRAY['Check if your state levies Professional Tax', 'Register on state commercial tax portal', 'Submit employer and employee details', 'Obtain PT Registration Certificate (PTRC)', 'Deduct PT from employee salaries monthly', 'File monthly/annual returns'], false),

-- Fire & Safety
('Fire NOC (No Objection Certificate)', 'Fire NOC', 'Fire & Safety', '{}', ARRAY['manufacturing', 'hospitality', 'retail', 'warehouse', 'commercial'], '{}', 'State Fire Services Department', NULL, ARRAY['Building Plan', 'Fire Safety Equipment Details', 'Occupancy Certificate', 'Fire Escape Plan', 'Fire Equipment Maintenance Records', 'Application Form'], 45, 2000, 25000, 3, 'Renewal required every 1-3 years depending on state.', NULL, NULL, 'Fire Services Act (State-specific)', 'conditional', ARRAY['Submit application to State Fire Services', 'Provide building plan and fire safety details', 'Install required fire safety equipment', 'Schedule fire safety inspection', 'Receive NOC after compliance'], false),

-- Environmental
('Consent to Establish (CTE) / Consent to Operate (CTO)', 'PCB NOC', 'Environmental', '{}', ARRAY['manufacturing', 'chemicals', 'industrial', 'production'], '{}', 'State Pollution Control Board', 'https://parivesh.nic.in', ARRAY['Environmental Impact Assessment (if required)', 'Factory Plan', 'Process Flow Diagram', 'Pollution Control Equipment Details', 'Water/Air Emission Data', 'NOC from Local Authority'], 120, 10000, 200000, 5, 'Renewal required. CTO renewed every 5 years for green category.', NULL, NULL, 'Water (Prevention and Control of Pollution) Act, 1974; Air Act, 1981', 'conditional', ARRAY['Apply on PARIVESH portal or state PCB', 'Submit project details and pollution control plan', 'Get EIA clearance if applicable', 'Pay applicable fees', 'Board inspection', 'CTE/CTO issued'], true),

-- Import/Export
('Import Export Code (IEC)', 'IEC', 'Import/Export', '{}', ARRAY['import', 'export', 'international_trade'], '{}', 'Directorate General of Foreign Trade (DGFT)', 'https://dgft.gov.in', ARRAY['PAN Card', 'Aadhaar Card', 'Certificate of Incorporation', 'Bank Account Details (cancelled cheque)', 'Address Proof of Premises', 'Digital Signature (for online filing)'], 7, 500, 500, NULL, 'No renewal required. Lifetime validity. Must update if details change.', NULL, NULL, 'Foreign Trade (Development & Regulation) Act, 1992', 'conditional', ARRAY['Register on DGFT portal', 'Fill online application with Aadhaar OTP', 'Upload PAN, bank details, and address proof', 'Pay ₹500 fee', 'IEC issued digitally in 3-7 days'], false),

-- Certifications
('DPIIT Recognition (Startup India)', 'DPIIT', 'Certifications', '{}', ARRAY['startup', 'technology', 'innovation'], '{}', 'Department for Promotion of Industry and Internal Trade', 'https://www.startupindia.gov.in', ARRAY['Certificate of Incorporation', 'PAN Card', 'Brief Description of Innovation', 'Director/Founder Aadhaar', 'Pitch Deck (optional)'], 14, 0, 0, 10, 'Valid for 10 years from incorporation. No renewal needed.', NULL, NULL, 'Startup India Initiative, 2016', 'recommended', ARRAY['Register on Startup India portal', 'Fill application with business innovation details', 'Submit COI and PAN', 'DPIIT reviews application', 'Recognition certificate issued'], false),

('MSME / Udyam Registration', 'MSME', 'Certifications', '{}', '{}', '{}', 'Ministry of MSME', 'https://udyamregistration.gov.in', ARRAY['Aadhaar Card', 'PAN Card', 'GST Number (if applicable)', 'Bank Account Details'], 1, 0, 0, NULL, 'No renewal. Lifetime validity. Update if details change.', NULL, NULL, 'MSME Development Act, 2006', 'recommended', ARRAY['Visit udyamregistration.gov.in', 'Enter Aadhaar and verify via OTP', 'Fill business details, investment, and turnover', 'Submit — certificate generated instantly', 'Download Udyam Registration Certificate'], false),

('ISO 9001 Certification', 'ISO 9001', 'Certifications', '{}', '{}', '{}', 'Accredited Certification Body (e.g., Bureau Veritas, TÜV, BSI)', NULL, ARRAY['Quality Manual', 'Process Documentation', 'Internal Audit Reports', 'Management Review Records', 'CAPA Records', 'Training Records'], 90, 50000, 500000, 3, 'Annual surveillance audits. Re-certification every 3 years.', NULL, NULL, 'ISO 9001:2015 Quality Management Standard', 'recommended', ARRAY['Implement Quality Management System (QMS)', 'Document processes and procedures', 'Conduct internal audits', 'Select accredited certification body', 'Stage 1 audit (documentation review)', 'Stage 2 audit (on-site assessment)', 'Certification issued after successful audit'], true),

-- Labour Specific
('ESI Registration', 'ESI', 'Factory & Labour', '{}', '{}', '{}', 'Employees State Insurance Corporation', 'https://esic.gov.in', ARRAY['Certificate of Incorporation', 'PAN Card', 'Address Proof', 'Bank Account Details', 'Employee List with Salary Details', 'Attendance Register'], 15, 0, 0, NULL, 'Self-renewing. Monthly contribution required.', 10, NULL, 'ESI Act, 1948', 'conditional', ARRAY['Register on ESIC portal', 'Submit employer and establishment details', 'Upload documents', 'Receive 17-digit employer code', 'Register employees individually', 'Start monthly ESI contributions'], false),

('EPF Registration', 'EPF', 'Factory & Labour', '{}', '{}', '{}', 'Employees Provident Fund Organisation', 'https://www.epfindia.gov.in', ARRAY['Certificate of Incorporation', 'PAN Card', 'Address Proof', 'Bank Account Details', 'Employee Details', 'Digital Signature Certificate'], 15, 0, 0, NULL, 'Self-renewing. Monthly contribution required.', 20, NULL, 'EPF & Miscellaneous Provisions Act, 1952', 'conditional', ARRAY['Register on EPFO unified portal', 'Submit establishment details', 'Upload KYC documents', 'Receive establishment code', 'Register employees with UAN', 'Start monthly PF contributions'], false),

('GST Registration', 'GST', 'Trade & Municipal', '{}', '{}', '{}', 'Central Board of Indirect Taxes and Customs', 'https://www.gst.gov.in', ARRAY['PAN Card', 'Aadhaar Card', 'Proof of Business Registration', 'Address Proof of Business', 'Bank Account Details', 'Digital Signature', 'Photographs of Promoters/Directors', 'Authorization Letter'], 15, 0, 0, NULL, 'No renewal. Cancellation if business closes.', NULL, NULL, 'Central Goods and Services Tax Act, 2017', 'conditional', ARRAY['Visit gst.gov.in and click New Registration', 'Fill Part A with PAN, mobile, email', 'Verify via OTP and get TRN', 'Fill Part B with business details', 'Upload required documents', 'Submit application', 'GSTIN issued after verification'], false);
