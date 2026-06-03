import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Button, Hr, Section,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = "Shomi"

interface WelcomeEmailProps {
  name?: string
}

const WelcomeEmail = ({ name }: WelcomeEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Welcome to {SITE_NAME} — discover events near you! 🎉</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={headerSection}>
          <Heading style={h1}>
            {name ? `Hey ${name}! 👋` : 'Hey there! 👋'}
          </Heading>
          <Text style={heroText}>
            Welcome to <strong>{SITE_NAME}</strong>
          </Text>
        </Section>

        <Text style={text}>
          We're stoked you've joined us! {SITE_NAME} is your go-to for discovering
          amazing events happening near you — from live music and food pop-ups to
          art shows and community hangouts.
        </Text>

        <Text style={text}>
          Here's how to get started:
        </Text>

        <Section style={stepSection}>
          <Text style={stepText}>🎯 <strong>Set your interests</strong> — so we can show you events you'll actually love</Text>
          <Text style={stepText}>📍 <strong>Explore the map</strong> — find what's happening around you right now</Text>
          <Text style={stepText}>👥 <strong>Follow friends</strong> — see where your crew is heading</Text>
        </Section>

        <Section style={ctaSection}>
          <Button style={button} href="https://shomi-app.lovable.app/dashboard">
            Start Exploring
          </Button>
        </Section>

        <Hr style={hr} />

        <Text style={footer}>
          We're new too, and we'd love your feedback as we grow together.
          Got questions or ideas? Reach out anytime at{' '}
          <a href="mailto:ask@shomievents.com" style={link}>ask@shomievents.com</a>
        </Text>

        <Text style={signoff}>
          See you out there! 🎶<br />
          The {SITE_NAME} Team
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: WelcomeEmail,
  subject: `Welcome to ${SITE_NAME}! 🎉`,
  displayName: 'Welcome email',
  previewData: { name: 'Alex' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Arial', 'Helvetica', sans-serif" }
const container = { padding: '30px 25px', maxWidth: '520px', margin: '0 auto' }
const headerSection = { textAlign: 'center' as const, marginBottom: '24px' }
const h1 = { fontSize: '26px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '0 0 8px' }
const heroText = { fontSize: '16px', color: '#555555', margin: '0' }
const text = { fontSize: '15px', color: '#333333', lineHeight: '1.6', margin: '0 0 16px' }
const stepSection = { margin: '8px 0 24px', padding: '16px 20px', backgroundColor: '#f5ffe0', borderRadius: '12px' }
const stepText = { fontSize: '14px', color: '#333333', lineHeight: '1.6', margin: '0 0 8px' }
const ctaSection = { textAlign: 'center' as const, margin: '24px 0' }
const button = {
  backgroundColor: '#b8f035',
  color: '#0a0a0a',
  fontWeight: 'bold' as const,
  fontSize: '15px',
  padding: '14px 32px',
  borderRadius: '16px',
  textDecoration: 'none',
  display: 'inline-block',
}
const hr = { borderColor: '#e5e5e5', margin: '24px 0' }
const footer = { fontSize: '13px', color: '#777777', lineHeight: '1.5', margin: '0 0 12px' }
const link = { color: '#7c3aed' }
const signoff = { fontSize: '14px', color: '#333333', margin: '0' }
