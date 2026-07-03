#ifndef SENTINEL_OUTPUTS_H
#define SENTINEL_OUTPUTS_H

#include <stdint.h>

#include "decision.h"

void outputs_init();
void outputs_apply(const OutputCommand& cmd, uint32_t now_ms);
void outputs_periodic(uint32_t now_ms);

#endif
