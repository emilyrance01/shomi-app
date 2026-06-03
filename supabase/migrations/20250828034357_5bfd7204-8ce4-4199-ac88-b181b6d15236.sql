-- Update the existing host application to link it to the user who submitted it
UPDATE host_applications 
SET submitted_by = (
  SELECT user_id 
  FROM profiles 
  WHERE email = host_applications.business_email 
  LIMIT 1
)
WHERE submitted_by IS NULL AND business_email IS NOT NULL;

-- Update the host record to verified status for the existing host
UPDATE hosts 
SET verification_status = 'verified'
WHERE user_id = 'd11912dc-5bfc-4b5e-b4e7-184e83e091cd';