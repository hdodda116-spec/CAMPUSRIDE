#pragma once
#include <string>

struct QueueNode {
    std::string studentId;
    std::string studentName;
    QueueNode* next{nullptr};
};

class QueueManager {
    struct BusQueue { QueueNode* front{nullptr}; QueueNode* rear{nullptr}; int size{0}; } queues[5];
    bool validBus(int bus) const { return bus >= 1 && bus <= 4; }
public:
    ~QueueManager();
    bool joinQueue(const std::string& id, const std::string& name, int bus);
    bool leaveQueue(const std::string& id, int bus);
    bool boardBus(std::string& id, int bus);
    int getPosition(const std::string& id, int bus) const;
    int getStudentBus(const std::string& id) const;
    int getQueueSize(int bus) const;
    int getTotalQueueSize() const;
};
