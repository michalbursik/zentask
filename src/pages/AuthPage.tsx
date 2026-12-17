import {Box, Button, Link, Text} from '@chakra-ui/react';
import {Link as RouterLink} from 'react-router-dom';
import {routes} from '../routes';
import {useState} from 'react';
import {textField} from '../components/forms/Form';
import {useForm} from '../hooks/useForm';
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
  const {signIn, register: createAccount} = useAuth();
  const form = useForm(
    {first_name: '', last_name: '', email: '', password: ''},
    {
      mode: 'onSubmit',
      required: register ? ['first_name', 'last_name', 'email', 'password'] : ['email', 'password'],
    }
  );
  const busy = form.pending;
  const demo = !register && form.values.email.trim().toLowerCase() === demoEmail;
  const switchLabel = register ? 'Log in' : 'Register';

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
          aria-busy={busy}
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit((values) =>
              register
                ? createAccount(values)
                : signIn({email: values.email, password: values.password})
            );
          }}
        >
          {register && (
            <>
              <Field
                {...textField(form, 'first_name')}
                label="First name"
                autoComplete="given-name"
              />
              <Field
                {...textField(form, 'last_name')}
                label="Last name"
                autoComplete="family-name"
              />
            </>
          )}
          <Field {...textField(form, 'email')} label="Email" type="email" autoComplete="username" />
          <Field
            {...textField(form, 'password')}
            label="Password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
          />
          {demo && <Riddle />}
          {form.failure && <Feedback message={form.failure} />}
          <Button type="submit" w="full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Register' : 'Log in'}
            {!busy && <Icon name="forward" />}
          </Button>
        </form>
        <Text textAlign="center" fontSize="text.small" color="text.secondary" mt="4">
          {register ? 'Already have an account?' : 'Don’t have an account?'}{' '}
          <Link
            display="inline"
            asChild
            aria-disabled={busy || undefined}
            cursor={busy ? 'not-allowed' : 'pointer'}
            color="fill.brand"
            focusRingColor="border.brand"
            fontWeight="text.alternative"
          >
            {busy ? (
              <span>{switchLabel}</span>
            ) : (
              <RouterLink to={register ? routes.login : routes.register}>{switchLabel}</RouterLink>
            )}
          </Link>
        </Text>
      </Card>
    </Box>
  );
}
