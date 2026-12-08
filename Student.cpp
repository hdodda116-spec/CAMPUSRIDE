#pragma once
#include <string>
#include <vector>
class BusCapacity {
    std::vector<std::string> occupants[5];
public:
    static constexpr int MAX_SEATS=40;
    bool boardStudent(int bus,const std::string& id);
    bool leaveStudent(int bus,const std::string& id);
    bool isBoarded(int bus,const std::string& id) const;
    int getOccupiedSeats(int bus) const;
    int getAvailableSeats(int bus) const;
};
