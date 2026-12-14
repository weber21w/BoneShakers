#ifndef BONE_NET_H
#define BONE_NET_H
#include <stdint.h>
#include <stdbool.h>

enum { BONE_NET_OFF, BONE_NET_CONNECTING, BONE_NET_MATCHED, BONE_NET_ERROR };
enum { BONE_NET_ERR_MODULE=1, BONE_NET_ERR_PROTOCOL, BONE_NET_ERR_TIMEOUT,
       BONE_NET_ERR_BACKEND };

/* All consoles choose the same total (2..4), with one controller per console.
 * Slot zero chooses the course after matching. The remaining slots are CPUs.
 * Call Service every video field, including menus and expensive rendering. */
void BoneNet_Start(uint8_t players);
void BoneNet_Stop(void);
void BoneNet_Service(void);
uint8_t BoneNet_Status(void);
uint8_t BoneNet_LocalPlayer(void);
uint8_t BoneNet_HumanMask(void);
uint8_t BoneNet_Error(void);

/* Latches localValue once. WAIT/retry never resamples it. Returns each granted
 * frame once, expanded into canonical slots 0..3 (CPU slots contain zero).
 * No prediction or input delay: the first grant may carry a course config. */
bool BoneNet_Exchange(uint16_t localValue,uint16_t out[4]);
#endif
