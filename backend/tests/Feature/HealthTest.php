<?php

it('reports a healthy application', function (): void {
    $this->get('/up')->assertOk();
});
