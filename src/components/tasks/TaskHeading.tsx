import {Link} from 'react-router-dom';
import {routes} from '../../routes';
import {Flex, IconButton, Text} from '@chakra-ui/react';
import {Icon} from '../Controls';

export function TaskHeading({title, taskKey}: {title: string; taskKey?: string}) {
  return (
    <Flex align="center" gap="3" mb="6">
      <IconButton asChild aria-label="Back" boxSize="7" minW="7" p="0" variant="subtle">
        <Link to={routes.taskIndex}>
          <Icon name="backwards" />
        </Link>
      </IconButton>
      <h1>{title}</h1>
      {taskKey && (
        <Text
          as="code"
          flexShrink="0"
          maxW="40%"
          fontFamily="mono"
          fontSize="11px"
          color="text.tertiary"
        >
          {taskKey}
        </Text>
      )}
    </Flex>
  );
}
