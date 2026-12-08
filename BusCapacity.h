#pragma once
#include <string>
#include <vector>
class SpecialModes {
    std::vector<std::string> active;
public:
    bool activate(const std::string& mode);
    bool deactivate(const std::string& mode);
    bool isActive(const std::string& mode) const;
    const std::vector<std::string>& getActive() const { return active; }
};
