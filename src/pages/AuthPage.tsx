import {Box, Button, Link, Text} from '@chakra-ui/react';
import {FormEvent, useState} from 'react';
import {ApiError, errorMessage, FieldErrors} from '../auth/api';
import {useAuth} from '../auth/AuthProvider';
import {Card, Feedback, Field, Icon, Logo} from '../components/Controls';

const demoEmail = 'martin@srpon.test';

function Riddle() {
  const [revealed, setRevealed] = useState(false);
  return (
    <Box as="aside" layerStyle="notice" mb="4">
      <strong>Can you guess the password?</strong>
      <Text my="1.5">
        I have keys but open no locks.
        <br />I have a space but no room.
        <br />
        You can enter, but you can’t go outside.
        <br />
        What am I?
      </Text>
      {revealed ? (
        <span role="status">
          The answer is <strong>keyboard</strong>.
        </span>
      ) : (
        <Button
          variant="plain"
          color="fill.brand"
          _hover={{textDecoration: 'underline'}}
          onClick={() => setRevealed(true)}
        >
          Reveal answer
        </Button>
      )}
    </Box>
  );
}

export function AuthPage({register}: {register: boolean}) {
  const {signIn, register: createAccount, pending} = useAuth();
  const [demo, setDemo] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState('');
  const busy = pending !== null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '');
    const missing: FieldErrors = {};
    for (const name of form.keys()) {
      if (!value(name).trim()) missing[name] = ['The field is mandatory'];
    }
    setFailure('');
    setErrors(missing);
    if (Object.keys(missing).length) return;

    const credentials = {email: value('email'), password: value('password')};
    try {
      if (register) {
        await createAccount({
          ...credentials,
          first_name: value('first_name'),
          last_name: value('last_name'),
        });
      } else {
        await signIn(credentials);
      }
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.errors).length) setErrors(error.errors);
      else setFailure(errorMessage(error));
    }
  }

  return (
    <Box className="auth" maxW="440px" mx="auto" mt="6">
      <Logo />
      <Card>
        <h1>{register ? 'Create your account!' : 'It’s good to have you back!'}</h1>
        <Text fontSize="text.small" color="text.secondary" mt="2" mb="6">
          {register
            ? 'Welcome to Zentask! Enter your name, email and password to start organising your tasks.'
            : `Try the demo account with four sample tasks. Enter ${demoEmail} to see a password hint.`}
        </Text>
        <form
          noValidate
          onSubmit={submit}
          aria-busy={busy}
          onChange={(event) => {
            const field = (event.target as HTMLInputElement).name;
            setErrors((previous) => ({...previous, [field]: []}));
            setFailure('');
          }}
        >
          {register && (
            <>
              <Field
                label="First name"
                name="first_name"
                readOnly={busy}
                autoComplete="given-name"
                error={errors.first_name?.[0]}
              />
              <Field
                label="Last name"
                name="last_name"
                readOnly={busy}
                autoComplete="family-name"
                error={errors.last_name?.[0]}
              />
            </>
          )}
          <Field
            label="Email"
            name="email"
            readOnly={busy}
            type="email"
            autoComplete="username"
            error={errors.email?.[0]}
            onChange={(event) => setDemo(event.target.value.trim().toLowerCase() === demoEmail)}
          />
          <Field
            label="Password"
            name="password"
            readOnly={busy}
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            error={errors.password?.[0]}
          />
          {!register && demo && <Riddle />}
          {failure && <Feedback message={failure} />}
          <Button type="submit" w="full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Register' : 'Log in'}
            {!busy && <Icon name="forward" />}
          </Button>
        </form>
        <Text textAlign="center" fontSize="text.small" color="text.secondary" mt="4">
          {register ? 'Already have an account?' : 'Don’t have an account?'}{' '}
          <Link
            display="inline"
            href={busy ? undefined : register ? '#/login' : '#/register'}
            aria-disabled={busy || undefined}
            cursor={busy ? 'not-allowed' : 'pointer'}
            color="fill.brand"
            focusRingColor="border.brand"
            fontWeight="text.alternative"
          >
            {register ? 'Log in' : 'Register'}
          </Link>
        </Text>
      </Card>
    </Box>
  );
}
