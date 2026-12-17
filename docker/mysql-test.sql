CREATE DATABASE IF NOT EXISTS `zentask_test`;
CREATE USER IF NOT EXISTS 'zentask_test'@'%' IDENTIFIED BY 'zentask-test-local';
GRANT ALL ON `zentask\_test`.* TO 'zentask_test'@'%';
