-- Add external ticket URL support to events
ALTER TABLE user_created_events 
ADD COLUMN external_ticket_url text,
ADD COLUMN ticket_price numeric,
ADD COLUMN currency text DEFAULT 'USD';

ALTER TABLE hosted_events 
ADD COLUMN external_ticket_url text;