<?php

namespace App\Traits;

trait Auditable
{
    public function auditModule(): string
    {
        return class_basename($this);
    }
}